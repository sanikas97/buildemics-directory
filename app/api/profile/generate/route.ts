import { NextResponse, type NextRequest } from "next/server";
import { extractText, getDocumentProxy } from "unpdf";
import { createClient } from "@/lib/supabase/server";
import {
  SYSTEM_PROMPT,
  profileDraftSchema,
  sanitizeDraft,
} from "@/lib/ai/profile-draft";

// Give the AI step enough time on Vercel (resume parsing can take 10-40 seconds)
export const maxDuration = 60;

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MAX_PDF_BYTES = 5 * 1024 * 1024;
const MAX_PAGES = 10;
const MAX_TEXT_CHARS = 20000;

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return fail("Forbidden.", 403);

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return fail("AI is not configured on the server.", 500);
  const model = process.env.GROQ_MODEL || "openai/gpt-oss-20b";

  // 1. Must be logged in
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("Please log in.", 401);

  // 2. One generation per minute (enforced by the database)
  const { data: claimed, error: claimError } = await supabase.rpc(
    "claim_generation_slot"
  );
  if (claimError) {
    console.error("claim_generation_slot failed:", claimError.message);
    return fail("Could not start. Please try again.", 500);
  }
  if (!claimed) {
    return fail("Please wait about a minute before generating again.", 429);
  }

  // 3. Download the student's own resume (the database rules allow only their own file)
  const { data: file, error: downloadError } = await supabase.storage
    .from("resumes")
    .download(`${user.id}/resume.pdf`);
  if (downloadError || !file) return fail("Upload your resume first.", 400);
  if (file.size > MAX_PDF_BYTES) return fail("Your resume is larger than 5 MB.", 400);

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") {
    return fail("Your resume file is not a valid PDF.", 400);
  }

  // 4. Read the text out of the PDF
  let text = "";
  try {
    const pdf = await getDocumentProxy(bytes);
    try {
      if (pdf.numPages > MAX_PAGES) {
        return fail(`Please upload a resume of at most ${MAX_PAGES} pages.`, 400);
      }
      const result = await withTimeout(extractText(pdf, { mergePages: true }), 15000);
      text = Array.isArray(result.text) ? result.text.join("\n") : result.text;
    } finally {
      // Free memory if this version of the PDF library offers destroy()
      const maybeDestroy = (pdf as unknown as { destroy?: () => Promise<void> })
        .destroy;
      if (typeof maybeDestroy === "function") {
        await maybeDestroy.call(pdf);
      }
    }
  } catch (error) {
    console.error(
      "PDF read failed:",
      error instanceof Error ? error.message : error
    );
    return fail("We could not read your PDF. Try exporting it again.", 422);
  }

  text = text.trim();
  if (text.length < 100) {
    return fail(
      "We could not find readable text in your PDF. Scanned images are not supported yet.",
      422
    );
  }
  text = text.slice(0, MAX_TEXT_CHARS).replaceAll("</resume>", "");

  // 5. Ask Groq
  let groqResponse: Response;
  try {
    groqResponse = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_completion_tokens: 4000,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `<resume>\n${text}\n</resume>` },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "student_profile",
            strict: true,
            schema: profileDraftSchema,
          },
        },
      }),
      signal: AbortSignal.timeout(45000),
    });
  } catch {
    return fail("The AI service did not respond in time. Please try again.", 504);
  }

  if (!groqResponse.ok) {
    // Log only the status and error message. Never log the resume text.
    let detail = "";
    try {
      const body = await groqResponse.json();
      detail = String(body?.error?.message ?? "").slice(0, 300);
    } catch {
      // ignore
    }
    console.error("Groq request failed:", groqResponse.status, detail);
    return fail("The AI service returned an error. Please try again later.", 502);
  }

  // 6. Check and clean the answer, then save the private draft
  let raw: unknown;
  try {
    const completion = await groqResponse.json();
    raw = JSON.parse(completion?.choices?.[0]?.message?.content ?? "");
  } catch {
    return fail("The AI returned an unexpected answer. Please try again.", 502);
  }

  const draft = sanitizeDraft(raw);

  const { error: saveError } = await supabase.rpc("save_profile_draft", {
    p_data: draft,
    p_model: model,
  });
  if (saveError) {
    console.error("save_profile_draft failed:", saveError.message);
    return fail("Could not save your draft. Please try again.", 500);
  }

  return NextResponse.json({ ok: true });
}