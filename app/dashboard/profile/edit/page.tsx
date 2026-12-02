import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sanitizeDraft } from "@/lib/ai/profile-draft";
import ProfileEditor, { type SavedProfile } from "./profile-editor";

async function EditContent() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "full_name, headline, bio, college, degree, graduation_year, location, skills, github_url, linkedin_url, portfolio_url, is_published"
    )
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    return <p className="mt-8">We could not load your profile. Please try again.</p>;
  }

  const { data: draftRow } = await supabase
    .from("profile_drafts")
    .select("data")
    .eq("user_id", user.id)
    .maybeSingle();

  const draft = draftRow?.data ? sanitizeDraft(draftRow.data) : null;

  return (
    <>
      {profile.is_published && (
        <p className="mt-6 max-w-2xl rounded-lg bg-brand-lilac/20 p-4 text-sm">
          Your profile is published. Changes you save here appear publicly
          right away.
        </p>
      )}
      <ProfileEditor
        userId={user.id}
        profile={profile as SavedProfile}
        draft={draft}
      />
    </>
  );
}

export default function EditProfilePage() {
  return (
    <>
      <Link
        href="/dashboard"
        className="text-sm font-medium text-brand-purple hover:underline"
      >
        ← Back to dashboard
      </Link>

      <h1 className="mt-4 text-3xl font-bold text-brand-deep">
        Review and edit your profile
      </h1>
      <p className="mt-2 max-w-2xl">
        Check every detail and fix anything that is wrong. Your profile stays
        private until you choose to publish it.
      </p>

      <Suspense fallback={<p className="mt-8">Loading...</p>}>
        <EditContent />
      </Suspense>
    </>
  );
}