import { connection } from "next/server";
import { getSiteUrl } from "@/lib/site";
import { listPublishedProfiles } from "@/lib/public-index";

// Student-written text is cleaned so it cannot break the file's formatting.
function clean(text: string, max: number) {
  return text
    .replace(/[\[\]()<>`*_#|\\]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export async function GET() {
  await connection();

  const siteUrl = getSiteUrl();
  const students = await listPublishedProfiles(200);

  const studentLines = students
    .map((s) => ({ name: clean(s.full_name, 80), slug: s.slug }))
    .filter((s) => s.name !== "")
    .map((s) => `- [${s.name}](${siteUrl}/students/${s.slug})`);

  const lines = [
    "# Buildemics Student Directory",
    "",
    "> A public directory of students who have chosen to publish a profile. Each profile shows the student's headline, education, skills, links and projects, and includes Schema.org Person structured data.",
    "",
    "Every profile was published by the student after giving explicit consent. Email addresses and resume files are never published. Students can unpublish at any time, so pages may disappear.",
    "",
    "## Directory",
    "",
    `- [Student directory](${siteUrl}/students): Search published students by name, skill, college or city, and filter by skill, graduation year or Buildemics Researcher status.`,
    "",
    "## Students",
    "",
    ...(studentLines.length > 0
      ? studentLines
      : ["- No students have published a profile yet."]),
    "",
    "## Optional",
    "",
    `- [Sitemap](${siteUrl}/sitemap.xml)`,
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}