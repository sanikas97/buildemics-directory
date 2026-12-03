import type { PublicProfile } from "@/lib/directory";

function truncate(text: string, max: number) {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

// Schema.org "Person" description of a student, for search engines
export function buildPersonJsonLd(profile: PublicProfile, siteUrl: string) {
  const url = `${siteUrl}/students/${profile.slug}`;
  const thisYear = new Date().getFullYear();
  const graduated =
    profile.graduation_year !== null && profile.graduation_year <= thisYear;

  const sameAs = [
    profile.github_url,
    profile.linkedin_url,
    profile.portfolio_url,
  ].filter((link): link is string => Boolean(link));

  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${url}#person`,
    name: profile.full_name,
    url,
    mainEntityOfPage: url,
  };

  const description = profile.bio ?? profile.headline;
  if (description) data.description = truncate(description, 300);

  if (profile.college) {
    data[graduated ? "alumniOf" : "affiliation"] = {
      "@type": "CollegeOrUniversity",
      name: profile.college,
    };
  }
  if (profile.location) {
    data.homeLocation = { "@type": "Place", name: profile.location };
  }
  if (profile.skills.length > 0) data.knowsAbout = profile.skills;
  if (sameAs.length > 0) data.sameAs = sameAs;
  if (profile.is_featured) data.award = "Buildemics Researcher";

  return data;
}

// Turns the data into text that is safe to place inside a <script> tag.
// Escaping "<" means a student's text can never close the tag and inject code.
export function jsonLdString(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}