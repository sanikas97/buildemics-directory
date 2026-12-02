"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function GenerateButton({
  hasResume,
  hasDraft,
}: {
  hasResume: boolean;
  hasDraft: boolean;
}) {
  const router = useRouter();
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    setError(null);
    setBusy(true);
    try {
      const response = await fetch("/api/profile/generate", { method: "POST" });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(body.error ?? "Something went wrong. Please try again.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network problem. Please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!hasResume) {
    return (
      <p className="text-sm">
        You need a resume first.{" "}
        <Link href="/dashboard/resume" className="font-semibold text-brand-purple hover:underline">
          Upload your resume
        </Link>
      </p>
    );
  }

  return (
    <div>
      {hasDraft && (
        <p className="mb-4">
          <Link
            href="/dashboard/profile/edit"
            className="inline-block rounded-lg bg-brand-purple px-5 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep"
          >
            Review and edit your profile →
          </Link>
        </p>
      )}

      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-1 h-4 w-4"
        />
        <span>
          I understand that the text of my resume will be sent to Groq, our AI
          provider, to draft my profile. Nothing is made public by this step.
        </span>
      </label>

      <button
        onClick={handleGenerate}
        disabled={!agreed || busy}
        className="mt-4 rounded-lg border border-brand-purple px-6 py-3 font-semibold text-brand-purple transition hover:bg-brand-chalk disabled:opacity-60"
      >
        {busy
          ? "Reading your resume..."
          : hasDraft
            ? "Generate a new draft"
            : "Generate my profile draft"}
      </button>

      {busy && (
        <p className="mt-3 text-sm text-brand-ink/70">
          This can take up to a minute. Please keep this page open.
        </p>
      )}
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </div>
  );
}