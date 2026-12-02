import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import ProjectsManager, { type Project } from "./projects-manager";

async function ProjectsContent() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data } = await supabase
    .from("projects")
    .select("id, title, description, tech_stack, project_url, repo_url")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return <ProjectsManager userId={user.id} projects={(data ?? []) as Project[]} />;
}

export default function ProjectsPage() {
  return (
    <>
      <Link
        href="/dashboard"
        className="text-sm font-medium text-brand-purple hover:underline"
      >
        ← Back to dashboard
      </Link>

      <h1 className="mt-4 text-3xl font-bold text-brand-deep">Your projects</h1>
      <p className="mt-2 max-w-2xl">
        Add up to 10 projects you are proud of. These stay private until you
        review your profile and choose to publish it.
      </p>

      <Suspense fallback={<p className="mt-8">Loading...</p>}>
        <ProjectsContent />
      </Suspense>
    </>
  );
}