import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicProfile } from "@/lib/directory";
import { getSiteUrl } from "@/lib/site";
import { buildPersonJsonLd, jsonLdString } from "@/lib/structured-data";

type Props = { params: Promise<{ slug: string }> };

function truncate(text: string, max: number) {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getPublicProfile(slug);

  if (!profile) {
    return {
      title: "Profile not available | Buildemics",
      robots: { index: false, follow: false },
    };
  }

  const title = `${profile.full_name} | Buildemics Student Directory`;
  const description = truncate(
    profile.headline ??
      profile.bio ??
      `${profile.full_name} on the Buildemics Student Directory`,
    160
  );
  const url = `${getSiteUrl()}/students/${profile.slug}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      type: "profile",
      title,
      description,
      url,
      siteName: "Buildemics",
    },
    twitter: { card: "summary", title, description },
  };
}

function ResearcherBadge() {
  return (
    <span className="inline-flex items-center rounded-full bg-brand-purple px-3 py-1 text-xs font-semibold text-white">
      ★ Buildemics Researcher
    </span>
  );
}

const linkClass = "font-semibold text-brand-purple hover:underline";
const linkRel = "nofollow noopener noreferrer";

async function ProfileContent({ params }: Props) {
  const { slug } = await params;
  const profile = await getPublicProfile(slug);
  if (!profile) notFound();

  const jsonLd = jsonLdString(buildPersonJsonLd(profile, getSiteUrl()));

  const details = [
    profile.degree,
    profile.college,
    profile.graduation_year ? String(profile.graduation_year) : null,
    profile.location,
  ].filter(Boolean);

  const links = [
    { label: "GitHub", url: profile.github_url },
    { label: "LinkedIn", url: profile.linkedin_url },
    { label: "Portfolio", url: profile.portfolio_url },
  ].filter((l): l is { label: string; url: string } => Boolean(l.url));

  const projects = profile.projects ?? [];

  return (
    <article className="space-y-6">
      <header className="rounded-2xl bg-white p-6 shadow sm:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold text-brand-deep sm:text-4xl">
            {profile.full_name}
          </h1>
          {profile.is_featured && <ResearcherBadge />}
        </div>

        {profile.headline && (
          <p className="mt-2 text-lg">{profile.headline}</p>
        )}

        {details.length > 0 && (
          <p className="mt-3 text-sm text-brand-ink/70">{details.join(" · ")}</p>
        )}

        {links.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-5 text-sm">
            {links.map((link) => (
              <li key={link.label}>
                <a
                  href={link.url}
                  target="_blank"
                  rel={linkRel}
                  className={linkClass}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        )}
      </header>

      {profile.bio && (
        <section className="rounded-2xl bg-white p-6 shadow">
          <h2 className="text-lg font-semibold text-brand-deep">About</h2>
          <p className="mt-3 whitespace-pre-line">{profile.bio}</p>
        </section>
      )}

      {profile.skills.length > 0 && (
        <section className="rounded-2xl bg-white p-6 shadow">
          <h2 className="text-lg font-semibold text-brand-deep">Skills</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {profile.skills.map((skill) => (
              <li
                key={skill}
                className="rounded-full bg-brand-lilac/30 px-3 py-1 text-sm font-medium text-brand-deep"
              >
                {skill}
              </li>
            ))}
          </ul>
        </section>
      )}

      {projects.length > 0 && (
        <section className="rounded-2xl bg-white p-6 shadow">
          <h2 className="text-lg font-semibold text-brand-deep">Projects</h2>
          <ul className="mt-4 space-y-4">
            {projects.map((project) => (
              <li key={project.id} className="rounded-lg bg-brand-lavender p-4">
                <h3 className="font-semibold text-brand-deep">{project.title}</h3>
                {project.description && (
                  <p className="mt-2 whitespace-pre-line text-sm">
                    {project.description}
                  </p>
                )}
                {project.tech_stack.length > 0 && (
                  <p className="mt-2 text-xs text-brand-ink/70">
                    {project.tech_stack.join(" · ")}
                  </p>
                )}
                {(project.project_url || project.repo_url) && (
                  <p className="mt-3 flex flex-wrap gap-4 text-sm">
                    {project.project_url && (
                      <a
                        href={project.project_url}
                        target="_blank"
                        rel={linkRel}
                        className={linkClass}
                      >
                        Live link
                      </a>
                    )}
                    {project.repo_url && (
                      <a
                        href={project.repo_url}
                        target="_blank"
                        rel={linkRel}
                        className={linkClass}
                      >
                        Code
                      </a>
                    )}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-xs text-brand-ink/60">
        This profile was published by the student with their consent.
      </p>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
    </article>
  );
}

export default function StudentProfilePage({ params }: Props) {
  return (
    <>
      <Link
        href="/students"
        className="text-sm font-medium text-brand-purple hover:underline"
      >
        ← Back to directory
      </Link>

      <div className="mt-4">
        <Suspense fallback={<p>Loading profile...</p>}>
          <ProfileContent params={params} />
        </Suspense>
      </div>
    </>
  );
}