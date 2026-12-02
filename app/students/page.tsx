import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { createPublicClient } from "@/lib/supabase/public";

export const metadata: Metadata = {
  title: "Student Directory | Buildemics",
  description:
    "Discover talented students, explore their skills and projects, and connect with the next generation of builders.",
};

const PAGE_SIZE = 12;

type SearchParams = {
  q?: string | string[];
  skill?: string | string[];
  year?: string | string[];
  researcher?: string | string[];
  page?: string | string[];
};

type DirectoryRow = {
  slug: string;
  full_name: string;
  headline: string | null;
  college: string | null;
  degree: string | null;
  graduation_year: number | null;
  location: string | null;
  skills: string[];
  is_featured: boolean;
  total_count: number | string;
};

type FacetRow = { kind: string; value: string; n: number | string };

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function buildHref(params: {
  q: string;
  skill: string;
  year: number | null;
  researcher: boolean;
  page: number;
}) {
  const usp = new URLSearchParams();
  if (params.q) usp.set("q", params.q);
  if (params.skill) usp.set("skill", params.skill);
  if (params.year) usp.set("year", String(params.year));
  if (params.researcher) usp.set("researcher", "1");
  if (params.page > 1) usp.set("page", String(params.page));
  const qs = usp.toString();
  return qs ? `/students?${qs}` : "/students";
}

function ResearcherBadge() {
  return (
    <span className="inline-flex items-center rounded-full bg-brand-purple px-2.5 py-0.5 text-xs font-semibold text-white">
      ★ Buildemics Researcher
    </span>
  );
}

function StudentCard({ student }: { student: DirectoryRow }) {
  const details = [
    student.degree,
    student.college,
    student.graduation_year ? String(student.graduation_year) : null,
    student.location,
  ].filter(Boolean);

  const shownSkills = student.skills.slice(0, 5);
  const extra = student.skills.length - shownSkills.length;

  return (
    <li>
      <Link
        href={`/students/${encodeURIComponent(student.slug)}`}
        className="block h-full rounded-2xl bg-white p-5 shadow transition hover:shadow-md"
      >
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold text-brand-deep">
            {student.full_name}
          </h2>
          {student.is_featured && <ResearcherBadge />}
        </div>

        {student.headline && <p className="mt-1 text-sm">{student.headline}</p>}

        {details.length > 0 && (
          <p className="mt-2 text-xs text-brand-ink/60">{details.join(" · ")}</p>
        )}

        {shownSkills.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {shownSkills.map((skill) => (
              <span
                key={skill}
                className="rounded-full bg-brand-lilac/30 px-3 py-1 text-xs font-medium text-brand-deep"
              >
                {skill}
              </span>
            ))}
            {extra > 0 && (
              <span className="px-1 py-1 text-xs text-brand-ink/60">
                +{extra} more
              </span>
            )}
          </div>
        )}
      </Link>
    </li>
  );
}

async function DirectoryResults({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;

  const q = (first(sp.q) ?? "").trim().slice(0, 80);
  const skill = (first(sp.skill) ?? "").trim().slice(0, 40);
  const yearNumber = Number(first(sp.year));
  const year =
    Number.isInteger(yearNumber) && yearNumber >= 2000 && yearNumber <= 2100
      ? yearNumber
      : null;
  const researcher = first(sp.researcher) === "1";
  const page = Math.max(
    1,
    Math.min(500, parseInt(first(sp.page) ?? "1", 10) || 1)
  );

  const supabase = createPublicClient();
  const [searchResult, facetResult] = await Promise.all([
    supabase.rpc("search_directory", {
      p_query: q || null,
      p_skill: skill || null,
      p_year: year,
      p_featured: researcher,
      p_limit: PAGE_SIZE,
      p_offset: (page - 1) * PAGE_SIZE,
    }),
    supabase.rpc("directory_facets"),
  ]);

  if (searchResult.error) {
    console.error("Directory search failed:", searchResult.error.message);
    return (
      <p className="mt-8">
        We could not load the directory right now. Please try again in a moment.
      </p>
    );
  }

  const rows = (searchResult.data ?? []) as DirectoryRow[];
  const total = rows.length > 0 ? Number(rows[0].total_count) : 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const facets = (facetResult.data ?? []) as FacetRow[];
  const skillOptions = facets
    .filter((f) => f.kind === "skill")
    .map((f) => f.value);
  if (skill && !skillOptions.some((s) => s.toLowerCase() === skill.toLowerCase())) {
    skillOptions.push(skill);
  }
  skillOptions.sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));
  
    const thisYear = new Date().getFullYear();
  const yearSet = new Set<number>();
  for (let y = thisYear - 2; y <= thisYear + 6; y++) yearSet.add(y);
  for (const f of facets) {
    if (f.kind === "year") yearSet.add(Number(f.value));
  }
  if (year) yearSet.add(year);
  const yearOptions = Array.from(yearSet).sort((a, b) => b - a);

  const hasFilters = Boolean(q || skill || year || researcher);
  const inputClass =
    "w-full rounded-lg border border-brand-lilac bg-white px-3 py-2 text-sm outline-none focus:border-brand-purple";

  return (
    <>
      <form
        key={`${q}|${skill}|${year}|${researcher}`}
        method="get"
        action="/students"
        className="mt-8 grid gap-4 rounded-2xl bg-white p-5 shadow sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="sm:col-span-2 lg:col-span-4">
          <label htmlFor="q" className="mb-1 block text-sm font-medium">
            Search
          </label>
          <input
            id="q"
            name="q"
            type="search"
            maxLength={80}
            defaultValue={q}
            placeholder="Name, skill, college or city"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="skill" className="mb-1 block text-sm font-medium">
            Skill
          </label>
          <select id="skill" name="skill" defaultValue={skill} className={inputClass}>
            <option value="">All skills</option>
            {skillOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="year" className="mb-1 block text-sm font-medium">
            Graduation year
          </label>
          <select
            id="year"
            name="year"
            defaultValue={year ? String(year) : ""}
            className={inputClass}
          >
            <option value="">Any year</option>
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="researcher"
              value="1"
              defaultChecked={researcher}
              className="h-4 w-4"
            />
            Buildemics Researchers only
          </label>
        </div>

        <div className="flex items-end gap-3">
          <button
            type="submit"
            className="rounded-lg bg-brand-purple px-5 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep"
          >
            Search
          </button>
          {hasFilters && (
            <Link
              href="/students"
              className="text-sm font-semibold text-brand-purple hover:underline"
            >
              Clear
            </Link>
          )}
        </div>
      </form>

      <p className="mt-6 text-sm text-brand-ink/70">
        {total === 1 ? "1 student" : `${total} students`}
        {hasFilters ? " match your search" : ""}
      </p>

      {rows.length === 0 ? (
        <div className="mt-4 rounded-2xl bg-white p-8 text-center shadow">
          {hasFilters || page > 1 ? (
            <>
              <p className="font-semibold">No students match your search.</p>
              <Link
                href="/students"
                className="mt-3 inline-block text-sm font-semibold text-brand-purple hover:underline"
              >
                See all students
              </Link>
            </>
          ) : (
            <p className="font-semibold">
              No students have published a profile yet. Check back soon.
            </p>
          )}
        </div>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {rows.map((student) => (
            <StudentCard key={student.slug} student={student} />
          ))}
        </ul>
      )}

      {totalPages > 1 && (
        <nav className="mt-8 flex items-center justify-between text-sm font-semibold">
          {page > 1 ? (
            <Link
              href={buildHref({ q, skill, year, researcher, page: page - 1 })}
              className="text-brand-purple hover:underline"
            >
              ← Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="font-normal text-brand-ink/70">
            Page {page} of {totalPages}
          </span>
          {page < totalPages ? (
            <Link
              href={buildHref({ q, skill, year, researcher, page: page + 1 })}
              className="text-brand-purple hover:underline"
            >
              Next →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}

export default function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <>
      <h1 className="text-4xl font-bold text-brand-deep">Student Directory</h1>
      <p className="mt-3 max-w-2xl text-lg">
        Discover talented students who have chosen to share their profile, and
        explore their skills and projects.
      </p>

      <Suspense fallback={<p className="mt-8">Loading students...</p>}>
        <DirectoryResults searchParams={searchParams} />
      </Suspense>
    </>
  );
}