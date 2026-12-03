import { connection } from "next/server";
import { getSiteUrl } from "@/lib/site";
import { listPublishedProfiles } from "@/lib/public-index";

function xmlEscape(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  // Build this fresh on every request, so unpublished profiles vanish at once.
  await connection();

  const siteUrl = getSiteUrl();
  // A sitemap may hold up to 50,000 addresses; we stop below that.
  const profiles = await listPublishedProfiles(45000);

  const entries = [
    `<url><loc>${xmlEscape(siteUrl)}/</loc></url>`,
    `<url><loc>${xmlEscape(siteUrl)}/students</loc></url>`,
    ...profiles.map((p) => {
      const loc = xmlEscape(`${siteUrl}/students/${p.slug}`);
      const lastmod = new Date(p.updated_at).toISOString();
      return `<url><loc>${loc}</loc><lastmod>${lastmod}</lastmod></url>`;
    }),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join("\n")}
</urlset>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}