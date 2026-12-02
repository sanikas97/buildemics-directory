import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

async function DashboardContent() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: resume } = await supabase
    .from("resumes")
    .select("uploaded_at")
    .eq("user_id", user.id)
    .maybeSingle();

  const { count: projectCount } = await supabase
    .from("projects")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);

  const { data: draftRow } = await supabase
    .from("profile_drafts")
    .select("generated_at")
    .eq("user_id", user.id)
    .maybeSingle();

  const { data: profileRow } = await supabase
    .from("profiles")
    .select("headline, bio, is_published")
    .eq("id", user.id)
    .maybeSingle();

  const hasDraft = Boolean(draftRow?.generated_at);
  const reviewed = Boolean(profileRow?.headline && profileRow?.bio);
  const published = Boolean(profileRow?.is_published);

  const fullName =
    typeof user.user_metadata?.full_name === "string" &&
    user.user_metadata.full_name.trim() !== ""
      ? user.user_metadata.full_name
      : "there";

  const joined = new Date(user.created_at).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const steps: {
    title: string;
    note: string;
    done: boolean;
    href?: string;
    cta?: string;
  }[] = [
    { title: "Create your account", note: "Done", done: true },
    {
      title: "Upload your resume (PDF)",
      note: resume ? "Uploaded" : "Not uploaded yet",
      done: Boolean(resume),
      href: "/dashboard/resume",
      cta: resume ? "Manage" : "Upload",
    },
    {
      title: "Add your projects",
      note: projectCount ? `${projectCount} added` : "None added yet",
      done: (projectCount ?? 0) > 0,
      href: "/dashboard/projects",
      cta: projectCount ? "Manage" : "Add",
    },
    {
      title: "Generate your AI draft",
      note: hasDraft
        ? "Draft ready"
        : resume
          ? "Not generated yet"
          : "Upload a resume first",
      done: hasDraft,
      href: resume ? "/dashboard/profile" : undefined,
      cta: hasDraft ? "View" : "Generate",
    },
    {
      title: "Review and edit your profile",
      note: reviewed
        ? "Saved"
        : hasDraft
          ? "AI draft ready to review"
          : "Not started",
      done: reviewed,
      href: "/dashboard/profile/edit",
      cta: reviewed ? "Edit" : hasDraft ? "Review" : "Start",
    },
    {
      title: "Give consent and publish your profile",
      note: published
        ? "Published"
        : reviewed
          ? "Private, ready to publish"
          : "Review your profile first",
      done: published,
      href: reviewed ? "/dashboard/publish" : undefined,
      cta: published ? "Manage" : "Publish",
    },
  ];

  return (
    <>
      <h1 className="text-3xl font-bold text-brand-deep">
        Welcome, {fullName}
      </h1>
      <p className="mt-2 max-w-2xl">
        This is your private dashboard. Nothing here is public. Your profile
        only appears in the directory after you review it and give your
        consent.
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl bg-white p-6 shadow">
          <h2 className="text-lg font-semibold text-brand-deep">Your account</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="font-medium text-brand-ink/60">Name</dt>
              <dd>{fullName === "there" ? "Not set" : fullName}</dd>
            </div>
            <div>
              <dt className="font-medium text-brand-ink/60">Email</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt className="font-medium text-brand-ink/60">Member since</dt>
              <dd>{joined}</dd>
            </div>
            <div>
              <dt className="font-medium text-brand-ink/60">Profile status</dt>
              <dd>{published ? "Public" : "Private"}</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow">
          <h2 className="text-lg font-semibold text-brand-deep">
            Your profile journey
          </h2>
          <ol className="mt-4 space-y-3">
            {steps.map((step) => (
              <li key={step.title} className="flex items-start gap-3">
                <span
                  className={
                    step.done
                      ? "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-purple text-xs text-white"
                      : "mt-0.5 h-5 w-5 shrink-0 rounded-full border-2 border-brand-lilac"
                  }
                >
                  {step.done ? "✓" : ""}
                </span>
                <div className="flex-1">
                  <p className="text-sm font-medium">{step.title}</p>
                  <p className="text-xs text-brand-ink/60">{step.note}</p>
                </div>
                {step.href && (
                  <Link
                    href={step.href}
                    className="text-sm font-semibold text-brand-purple hover:underline"
                  >
                    {step.cta}
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<p>Loading your dashboard...</p>}>
      <DashboardContent />
    </Suspense>
  );
}