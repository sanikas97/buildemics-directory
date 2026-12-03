import { createPublicClient } from "@/lib/supabase/public";

export type IndexEntry = {
  slug: string;
  full_name: string;
  updated_at: string;
  published_at: string | null;
};

const BATCH = 1000;

// Returns published, consented profiles only (newest first), up to "max".
export async function listPublishedProfiles(max: number): Promise<IndexEntry[]> {
  const supabase = createPublicClient();
  const all: IndexEntry[] = [];

  for (let from = 0; all.length < max; from += BATCH) {
    const { data, error } = await supabase
      .from("profiles")
      .select("slug, full_name, updated_at, published_at")
      .eq("is_published", true)
      .not("consent_given_at", "is", null)
      .order("published_at", { ascending: false, nullsFirst: false })
      .order("slug", { ascending: true })
      .range(from, from + BATCH - 1);

    if (error) {
      console.error("Listing published profiles failed:", error.message);
      throw new Error("Could not list profiles.");
    }
    if (!data || data.length === 0) break;

    all.push(...(data as IndexEntry[]));
    if (data.length < BATCH) break;
  }

  return all.slice(0, max);
}