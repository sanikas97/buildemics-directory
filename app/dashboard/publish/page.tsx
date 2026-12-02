import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import PublishPanel from "./publish-panel";

function Row({ label, value }: { label: string; value: string | number | null }) {
  return (
    <div>
      <dt className="font-medium text-brand-ink/60">{label}</dt>
      <dd>{value ?? <span className="text-brand-ink/40">Not provided</span>}</dd>
    </div>
  );
}

async function PublishContent() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "full_name, slug, headline, bio, college, degree, graduation_year, location, skills, github_url, linkedin_url, portfolio_url, is_published, consent_given_at"
    )
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    return <p className="mt-8">We could not load your profile. Please try again.</p>;
  }

  const { data: projects } = await supabase
    .from("projects")
    .select("id, title")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const missing: string[] = [];
  if (!String(profile.full_name ?? "").trim()) missing.push("your name");
  if (!String(profile.headline ?? "").trim()) missing.push("a headline");
  if (!String(profile.bio ?? "").trim()) missing.push("a bio");

  const skills: string[] = profile.skills ?? [];
  const projectList = (projects ?? []) as { id: string; title: string }[];

  const consentOn = profile.consent_given_at
    ? new Date(profile.consent_given_at as string).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-2">
      <section className="space-y-6">
        <div className="rounded-2xl bg-white p-6 shadow">
          <h2 className="text-lg font-semibold text-brand-deep">
            What will be public
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            <Row label="Name" value={profile.full_name || null} />
            <Row label="Headline" value={profile.headline} />
            <Row label="Bio" value={profile.bio} />
            <Row label="College" value={profile.college} />
            <Row label="Degree" value={profile.degree} />
            <Row label="Graduation year" value={profile.graduation_year} />
            <Row label="Location" value={profile.location} />
            <Row label="Skills" value={skills.length ? skills.join(", ") : null} />
            <Row label="GitHub" value={profile.github_url} />
            <Row label="LinkedIn" value={profile.linkedin_url} />
            <Row label="Portfolio" value={profile.portfolio_url} />
            <Row
              label={`Projects (${projectList.length})`}
              value={
                projectList.length ? projectList.map((p) => p.title).join(", ") : null
              }
            />
          </dl>
          <p className="mt-4 text-sm">
            Something wrong?{" "}
            <Link
              href="/dashboard/profile/edit"
              className="font-semibold text-brand-purple hover:underline"
            >
              Edit your profile
            </Link>{" "}
            or{" "}
            <Link
              href="/dashboard/projects"
              className="font-semibold text-brand-purple hover:underline"
            >
              manage your projects
            </Link>
            .
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow">
          <h2 className="text-lg font-semibold text-brand-deep">
            What always stays private
          </h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
            <li>Your email address</li>
            <li>Your resume file</li>
            <li>Your AI draft</li>
            <li>Your login details</li>
          </ul>
        </div>
      </section>

      <PublishPanel
        isPublished={Boolean(profile.is_published)}
        missing={missing}
        slug={profile.slug as string}
        consentOn={consentOn}
      />
    </div>
  );
}

export default function PublishPage() {
  return (
    <>
      <Link
        href="/dashboard"
        className="text-sm font-medium text-brand-purple hover:underline"
      >
        ← Back to dashboard
      </Link>

      <h1 className="mt-4 text-3xl font-bold text-brand-deep">
        Publish your profile
      </h1>
      <p className="mt-2 max-w-2xl">
        Your profile is private until you choose to publish it. Check what will
        be public, then give your consent.
      </p>

      <Suspense fallback={<p className="mt-8">Loading...</p>}>
        <PublishContent />
      </Suspense>
    </>
  );
}