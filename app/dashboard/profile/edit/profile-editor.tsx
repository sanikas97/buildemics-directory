"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { ProfileDraft } from "@/lib/ai/profile-draft";

export type SavedProfile = {
  full_name: string;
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
};

type FormState = {
  fullName: string;
  headline: string;
  bio: string;
  college: string;
  degree: string;
  graduationYear: string;
  location: string;
  skills: string;
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl: string;
};

function fromProfile(p: SavedProfile): FormState {
  return {
    fullName: p.full_name ?? "",
    headline: p.headline ?? "",
    bio: p.bio ?? "",
    college: p.college ?? "",
    degree: p.degree ?? "",
    graduationYear: p.graduation_year ? String(p.graduation_year) : "",
    location: p.location ?? "",
    skills: (p.skills ?? []).join(", "),
    githubUrl: p.github_url ?? "",
    linkedinUrl: p.linkedin_url ?? "",
    portfolioUrl: p.portfolio_url ?? "",
  };
}

function fromDraft(d: ProfileDraft, name: string): FormState {
  return {
    fullName: name,
    headline: d.headline ?? "",
    bio: d.bio ?? "",
    college: d.college ?? "",
    degree: d.degree ?? "",
    graduationYear: d.graduation_year ? String(d.graduation_year) : "",
    location: d.location ?? "",
    skills: d.skills.join(", "),
    githubUrl: d.github_url ?? "",
    linkedinUrl: d.linkedin_url ?? "",
    portfolioUrl: d.portfolio_url ?? "",
  };
}

function hasContent(p: SavedProfile) {
  return Boolean(
    p.headline ||
      p.bio ||
      p.college ||
      p.degree ||
      p.location ||
      p.graduation_year ||
      p.skills.length > 0 ||
      p.github_url ||
      p.linkedin_url ||
      p.portfolio_url
  );
}

function isValidUrl(value: string) {
  if (!value) return true;
  if (value.length > 300) return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function parseSkills(value: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of value.split(",")) {
    const skill = part.trim();
    if (!skill) continue;
    const key = skill.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(skill);
  }
  return result;
}

const inputClass =
  "w-full rounded-lg border border-brand-lilac px-3 py-2 outline-none focus:border-brand-purple";

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-brand-ink/60">{hint}</p>}
    </div>
  );
}

export default function ProfileEditor({
  userId,
  profile,
  draft,
}: {
  userId: string;
  profile: SavedProfile;
  draft: ProfileDraft | null;
}) {
  const router = useRouter();
  const startedFromDraft = !hasContent(profile) && draft !== null;

  const [form, setForm] = useState<FormState>(() =>
    startedFromDraft && draft
      ? fromDraft(draft, profile.full_name)
      : fromProfile(profile)
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(
    startedFromDraft
      ? "We filled this form from your AI draft. Nothing is saved until you click Save."
      : null
  );

  function update(field: keyof FormState, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function loadDraft() {
    if (!draft) return;
    if (
      !window.confirm(
        "Replace the form with your AI draft? Unsaved changes will be lost."
      )
    ) {
      return;
    }
    setForm(fromDraft(draft, form.fullName));
    setError(null);
    setMessage("AI draft loaded. Review it, then click Save.");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const fullName = form.fullName.trim();
    const headline = form.headline.trim();
    const bio = form.bio.trim();
    const college = form.college.trim();
    const degree = form.degree.trim();
    const location = form.location.trim();
    const githubUrl = form.githubUrl.trim();
    const linkedinUrl = form.linkedinUrl.trim();
    const portfolioUrl = form.portfolioUrl.trim();
    const skills = parseSkills(form.skills);
    const yearText = form.graduationYear.trim();

    if (fullName.length < 1 || fullName.length > 100) {
      setError("Please enter your name (up to 100 characters).");
      return;
    }
    if (headline.length > 160) {
      setError("The headline must be 160 characters or fewer.");
      return;
    }
    if (bio.length > 2000) {
      setError("The bio must be 2000 characters or fewer.");
      return;
    }
    if (college.length > 200 || degree.length > 200) {
      setError("College and degree must be 200 characters or fewer.");
      return;
    }
    if (location.length > 100) {
      setError("Location must be 100 characters or fewer.");
      return;
    }

    let graduationYear: number | null = null;
    if (yearText !== "") {
      graduationYear = Number(yearText);
      if (
        !Number.isInteger(graduationYear) ||
        graduationYear < 2000 ||
        graduationYear > 2100
      ) {
        setError("Graduation year must be a year between 2000 and 2100.");
        return;
      }
    }

    if (skills.length > 30 || skills.some((s) => s.length > 40)) {
      setError("Use at most 30 skills, each under 40 characters.");
      return;
    }
    if (
      !isValidUrl(githubUrl) ||
      !isValidUrl(linkedinUrl) ||
      !isValidUrl(portfolioUrl)
    ) {
      setError("Links must start with http:// or https://");
      return;
    }

    setBusy(true);
    const supabase = createClient();
    const { error: saveError } = await supabase
      .from("profiles")
      .update({
        full_name: fullName,
        headline: headline || null,
        bio: bio || null,
        college: college || null,
        degree: degree || null,
        graduation_year: graduationYear,
        location: location || null,
        skills,
        github_url: githubUrl || null,
        linkedin_url: linkedinUrl || null,
        portfolio_url: portfolioUrl || null,
      })
      .eq("id", userId);
    setBusy(false);

    if (saveError) {
      setError(`Could not save: ${saveError.message}`);
      return;
    }

    setMessage("Saved. Your profile is still private until you publish it.");
    router.refresh();
  }

  const skillList = parseSkills(form.skills);

  return (
    <form
      onSubmit={handleSave}
      className="mt-8 max-w-2xl space-y-5 rounded-2xl bg-white p-6 shadow"
    >
      {draft ? (
        <button
          type="button"
          onClick={loadDraft}
          className="text-sm font-semibold text-brand-purple hover:underline"
        >
          Replace the form with my AI draft
        </button>
      ) : (
        <p className="text-sm">
          Want a head start?{" "}
          <Link
            href="/dashboard/profile"
            className="font-semibold text-brand-purple hover:underline"
          >
            Generate an AI draft from your resume
          </Link>
        </p>
      )}

      <Field
        id="fullName"
        label="Name"
        hint="This is the name shown on your public profile if you publish."
      >
        <input
          id="fullName"
          required
          maxLength={100}
          value={form.fullName}
          onChange={(e) => update("fullName", e.target.value)}
          className={inputClass}
        />
      </Field>

      <Field
        id="headline"
        label="Headline"
        hint={`${form.headline.length}/160 · One line about you, for example "Final-year CSE student | Full-stack developer"`}
      >
        <input
          id="headline"
          maxLength={160}
          value={form.headline}
          onChange={(e) => update("headline", e.target.value)}
          className={inputClass}
        />
      </Field>

      <Field id="bio" label="Bio" hint={`${form.bio.length}/2000`}>
        <textarea
          id="bio"
          rows={5}
          maxLength={2000}
          value={form.bio}
          onChange={(e) => update("bio", e.target.value)}
          className={inputClass}
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="college" label="College">
          <input
            id="college"
            maxLength={200}
            value={form.college}
            onChange={(e) => update("college", e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field id="degree" label="Degree">
          <input
            id="degree"
            maxLength={200}
            value={form.degree}
            onChange={(e) => update("degree", e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field id="graduationYear" label="Graduation year">
          <input
            id="graduationYear"
            inputMode="numeric"
            placeholder="2027"
            value={form.graduationYear}
            onChange={(e) => update("graduationYear", e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field id="location" label="Location">
          <input
            id="location"
            maxLength={100}
            value={form.location}
            onChange={(e) => update("location", e.target.value)}
            className={inputClass}
          />
        </Field>
      </div>

      <Field
        id="skills"
        label="Skills (separate with commas)"
        hint={`${skillList.length}/30 skills`}
      >
        <textarea
          id="skills"
          rows={3}
          value={form.skills}
          onChange={(e) => update("skills", e.target.value)}
          className={inputClass}
        />
      </Field>

      {skillList.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {skillList.map((skill) => (
            <span
              key={skill}
              className="rounded-full bg-brand-lilac/30 px-3 py-1 text-xs font-medium text-brand-deep"
            >
              {skill}
            </span>
          ))}
        </div>
      )}

      <Field id="githubUrl" label="GitHub link">
        <input
          id="githubUrl"
          type="url"
          placeholder="https://github.com/..."
          value={form.githubUrl}
          onChange={(e) => update("githubUrl", e.target.value)}
          className={inputClass}
        />
      </Field>

      <Field id="linkedinUrl" label="LinkedIn link">
        <input
          id="linkedinUrl"
          type="url"
          placeholder="https://www.linkedin.com/in/..."
          value={form.linkedinUrl}
          onChange={(e) => update("linkedinUrl", e.target.value)}
          className={inputClass}
        />
      </Field>

      <Field id="portfolioUrl" label="Portfolio or website link">
        <input
          id="portfolioUrl"
          type="url"
          placeholder="https://..."
          value={form.portfolioUrl}
          onChange={(e) => update("portfolioUrl", e.target.value)}
          className={inputClass}
        />
      </Field>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      <button
        type="submit"
        disabled={busy}
        className="rounded-lg bg-brand-purple px-6 py-3 font-semibold text-white transition hover:bg-brand-deep disabled:opacity-60"
      >
        {busy ? "Saving..." : "Save profile"}
      </button>
    </form>
  );
}