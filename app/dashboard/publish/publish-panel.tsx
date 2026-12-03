"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CONSENT_TEXT, CONSENT_VERSION } from "@/lib/consent";

export default function PublishPanel({
  isPublished,
  missing,
  slug,
  consentOn,
}: {
  isPublished: boolean;
  missing: string[];
  slug: string;
  consentOn: string | null;
}) {
  const router = useRouter();
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handlePublish() {
    setError(null);
    setMessage(null);
    setBusy(true);
    const supabase = createClient();
    const { error: rpcError } = await supabase.rpc("publish_my_profile", {
      p_consent: true,
      p_policy_version: CONSENT_VERSION,
    });
    setBusy(false);

    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    setAgreed(false);
    setMessage("Your profile is now published.");
    router.refresh();
  }

  async function handleUnpublish() {
    if (
      !window.confirm(
        "Unpublish your profile? It will be hidden from the directory and your consent will be withdrawn."
      )
    ) {
      return;
    }
    setError(null);
    setMessage(null);
    setBusy(true);
    const supabase = createClient();
    const { error: rpcError } = await supabase.rpc("unpublish_my_profile");
    setBusy(false);

    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    setMessage("Your profile is now private again.");
    router.refresh();
  }

  if (isPublished) {
    return (
      <section className="h-fit rounded-2xl bg-white p-6 shadow">
        <p className="inline-block rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-800">
          Published
        </p>
        <p className="mt-4 text-sm">
          Your profile is public{consentOn ? `, with your consent given on ${consentOn}` : ""}.
        </p>
        <p className="mt-3 text-sm">
          Your public page:{" "}
          <Link
            href={`/students/${slug}`}
            className="break-all font-mono font-semibold text-brand-purple hover:underline"
          >
            /students/{slug}
          </Link>
        </p>
        <p className="mt-3 text-sm">
          Changes you save on the edit page appear publicly right away.
        </p>

        <button
          onClick={handleUnpublish}
          disabled={busy}
          className="mt-6 rounded-lg border border-red-300 px-6 py-3 font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
        >
          {busy ? "Working..." : "Unpublish my profile"}
        </button>

        <p className="mt-3 text-xs text-brand-ink/60">
          Unpublishing removes your profile from the directory right away.
          Copies that search engines have already saved can take a while to
          disappear.
        </p>

        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
        {message && <p className="mt-4 text-sm text-green-700">{message}</p>}
      </section>
    );
  }

  return (
    <section className="h-fit rounded-2xl bg-white p-6 shadow">
      <p className="inline-block rounded-full bg-brand-lilac/30 px-3 py-1 text-sm font-semibold text-brand-deep">
        Private
      </p>

      {missing.length > 0 ? (
        <div className="mt-4 text-sm">
          <p>Before you can publish, please add {missing.join(", ")}.</p>
          <Link
            href="/dashboard/profile/edit"
            className="mt-3 inline-block rounded-lg bg-brand-purple px-5 py-2 font-semibold text-white transition hover:bg-brand-deep"
          >
            Edit your profile
          </Link>
        </div>
      ) : (
        <>
          <label className="mt-4 flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-1 h-4 w-4"
            />
            <span>{CONSENT_TEXT}</span>
          </label>

          <button
            onClick={handlePublish}
            disabled={!agreed || busy}
            className="mt-5 rounded-lg bg-brand-purple px-6 py-3 font-semibold text-white transition hover:bg-brand-deep disabled:opacity-60"
          >
            {busy ? "Publishing..." : "Publish my profile"}
          </button>
        </>
      )}

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {message && <p className="mt-4 text-sm text-green-700">{message}</p>}
    </section>
  );
}