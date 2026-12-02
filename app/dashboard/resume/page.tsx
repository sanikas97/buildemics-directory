import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import ResumeUploader from "./resume-uploader";

async function ResumeContent() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: resume } = await supabase
    .from("resumes")
    .select("original_name, size_bytes, uploaded_at")
    .eq("user_id", user.id)
    .maybeSingle();

  const current = resume
    ? {
        name: resume.original_name as string,
        sizeKb: Math.max(1, Math.round((resume.size_bytes as number) / 1024)),
        uploadedOn: new Date(resume.uploaded_at as string).toLocaleDateString(
          "en-IN",
          { day: "numeric", month: "long", year: "numeric" }
        ),
      }
    : null;

  return <ResumeUploader userId={user.id} resume={current} />;
}

export default function ResumePage() {
  return (
    <>
      <Link
        href="/dashboard"
        className="text-sm font-medium text-brand-purple hover:underline"
      >
        ← Back to dashboard
      </Link>

      <h1 className="mt-4 text-3xl font-bold text-brand-deep">Your resume</h1>
      <p className="mt-2 max-w-2xl">
        Upload your resume as a PDF (up to 5 MB). Only you can open this file.
        In a later stage, AI will read it to draft your profile, and you will
        review everything before anything becomes public.
      </p>

      <Suspense fallback={<p className="mt-8">Loading...</p>}>
        <ResumeContent />
      </Suspense>
    </>
  );
}