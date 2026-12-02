"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const MAX_BYTES = 5 * 1024 * 1024;

type Props = {
  userId: string;
  resume: { name: string; sizeKb: number; uploadedOn: string } | null;
};

export default function ResumeUploader({ userId, resume }: Props) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const path = `${userId}/resume.pdf`;

  async function handleFileChosen(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // lets the same file be chosen again later
    if (!file) return;

    setError(null);
    setMessage(null);

    if (file.type !== "application/pdf") {
      setError("Please choose a PDF file.");
      return;
    }
    if (file.size === 0) {
      setError("That file is empty.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("That file is larger than 5 MB.");
      return;
    }
    // Real PDFs start with the characters %PDF-
    const header = await file.slice(0, 5).text();
    if (header !== "%PDF-") {
      setError("That file does not look like a real PDF.");
      return;
    }

    setBusy(true);
    const supabase = createClient();

    const { error: uploadError } = await supabase.storage
      .from("resumes")
      .upload(path, file, { upsert: true, contentType: "application/pdf" });

    if (uploadError) {
      setBusy(false);
      setError(`Upload failed: ${uploadError.message}`);
      return;
    }

    const { error: dbError } = await supabase.from("resumes").upsert({
      user_id: userId,
      file_path: path,
      original_name: file.name.slice(0, 255),
      size_bytes: file.size,
      uploaded_at: new Date().toISOString(),
    });

    setBusy(false);

    if (dbError) {
      setError(`Saved the file, but could not record it: ${dbError.message}`);
      return;
    }

    setMessage("Resume uploaded.");
    router.refresh();
  }

  async function handleView() {
    setError(null);
    const supabase = createClient();
    const { data, error: urlError } = await supabase.storage
      .from("resumes")
      .createSignedUrl(path, 60); // link works for 60 seconds

    if (urlError || !data) {
      setError("Could not open your resume. Please try again.");
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function handleDelete() {
    if (!window.confirm("Delete your resume? This cannot be undone.")) return;

    setError(null);
    setMessage(null);
    setBusy(true);
    const supabase = createClient();

    const { error: removeError } = await supabase.storage
      .from("resumes")
      .remove([path]);

    if (removeError) {
      setBusy(false);
      setError(`Could not delete the file: ${removeError.message}`);
      return;
    }

    const { error: dbError } = await supabase
      .from("resumes")
      .delete()
      .eq("user_id", userId);

    setBusy(false);

    if (dbError) {
      setError(`Could not update your record: ${dbError.message}`);
      return;
    }

    setMessage("Resume deleted.");
    router.refresh();
  }

  return (
    <section className="mt-8 max-w-xl rounded-2xl bg-white p-6 shadow">
      {resume ? (
        <div className="mb-6 rounded-lg bg-brand-lavender p-4 text-sm">
          <p className="font-semibold text-brand-deep">{resume.name}</p>
          <p className="mt-1 text-brand-ink/70">
            {resume.sizeKb} KB · uploaded on {resume.uploadedOn}
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button
              onClick={handleView}
              disabled={busy}
              className="rounded-lg border border-brand-purple px-4 py-2 font-semibold text-brand-purple transition hover:bg-brand-chalk disabled:opacity-60"
            >
              View resume
            </button>
            <button
              onClick={handleDelete}
              disabled={busy}
              className="rounded-lg border border-red-300 px-4 py-2 font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
            >
              Delete
            </button>
          </div>
        </div>
      ) : (
        <p className="mb-6 text-sm text-brand-ink/70">
          You have not uploaded a resume yet.
        </p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        onChange={handleFileChosen}
        className="hidden"
      />
      <button
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className="rounded-lg bg-brand-purple px-6 py-3 font-semibold text-white transition hover:bg-brand-deep disabled:opacity-60"
      >
        {busy ? "Working..." : resume ? "Replace resume" : "Upload resume (PDF)"}
      </button>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {message && <p className="mt-4 text-sm text-green-700">{message}</p>}
    </section>
  );
}