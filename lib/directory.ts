import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/public";

export type PublicProject = {
  id: string;
  title: string;
  description: string | null;
  tech_stack: string[];
  project_url: string | null;
  repo_url: string | null;
};

export type PublicProfile = {
  full_name: string;
  slug: string;
  headline: string | null;
  bio: string | null;
  college: string | null;
  degree: string | null;
  graduation_year: number | null;
  location: string | null;
  skills: string[];
  github_url: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
  is_featured: boolean;
  published_at: string | null;
  updated_at: string;
  projects: PublicProject[];
};

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// Loads one published profile (and its projects) for the public page.
// "cache" makes the page and its metadata share one database request.
export const getPublicProfile = cache(
  async (slug: string): Promise<PublicProfile | null> => {
    if (slug.length === 0 || slug.length > 80 || !SLUG_PATTERN.test(slug)) {
      return null;
    }

    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("profiles")
      .select(
        "full_name, slug, headline, bio, college, degree, graduation_year, location, skills, github_url, linkedin_url, portfolio_url, is_featured, published_at, updated_at, projects(id, title, description, tech_stack, project_url, repo_url, created_at)"
      )
      .eq("slug", slug)
      .eq("is_published", true)
      .not("consent_given_at", "is", null)
      .order("created_at", { referencedTable: "projects", ascending: false })
      .maybeSingle();

    if (error) {
      console.error("Public profile lookup failed:", error.message);
      throw new Error("Could not load this profile.");
    }

    return (data as PublicProfile | null) ?? null;
  }
);