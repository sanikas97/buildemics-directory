# Buildemics Student Directory

A public directory of students. Students register, upload a resume, let AI draft a structured profile, review and edit it, then publish it with explicit consent. Anyone can search the directory and open server-rendered profile pages.

## Features

- Registration, login and logout with Supabase Auth (email confirmation)
- Private student dashboard with a step-by-step profile journey
- Resume PDF upload to private storage, and project management (add, edit, delete)
- AI profile drafting from the resume with Groq, running only on the server
- Review and edit screen before anything is saved to the real profile
- Explicit consent, then publish or unpublish at any time
- Public searchable directory with skill, graduation year and Researcher filters
- Public profile pages at clean URLs (`/students/<slug>`), server-rendered
- "Buildemics Researcher" badge for featured students
- Schema.org `Person` JSON-LD on every profile page
- `sitemap.xml`, `robots.txt` and `llms.txt`
- Responsive design with the Buildemics brand colors

## Tech stack

- Next.js (App Router) with React and TypeScript
- Tailwind CSS
- Supabase: Auth, PostgreSQL, Storage
- Groq API for resume parsing
- GitHub for version control, Vercel for hosting

## How privacy works

- **Row Level Security** is enabled on every table. A student can read and change only their own rows.
- **Public data is opt-in.** The public sees a profile (and its projects) only when `is_published` is true and a consent timestamp exists. Unpublishing hides everything immediately.
- **Publishing goes through a database function.** Students cannot set the publish or consent columns directly. The function requires explicit consent and records every grant and withdrawal in a private `consent_events` table.
- **The Researcher badge cannot be self-awarded.** Students have no permission to change `is_featured`.
- **Resumes are private.** They live in a private storage bucket, one fixed path per student, and are opened through links that expire after 60 seconds.
- **AI drafts are private** and can be written only through database functions, with a one-per-minute limit per student.
- **The Groq key never reaches the browser.** It is read only inside a server route, and the resume text is sent to Groq only after the student ticks a consent box.
- **AI output is never trusted.** It is validated against a strict schema, then cleaned again on the server (lengths, link formats) before saving or display.
- **Email addresses are never published.** They are not stored in the public profile table.

## Getting started

### 1. Prerequisites

Node.js 20 or newer, Git, a free Supabase account, and a free Groq account.

### 2. Install

```bash
git clone https://github.com/sanikas97/buildemics-directory.git
cd buildemics-directory
npm install
```

### 3. Create the Supabase project

1. Create a project at https://supabase.com.
2. Open the SQL Editor and run the files in the `supabase/` folder **in this order**, each in a new query:
   1. `stage4-schema.sql`
   2. `stage5a-resume-storage.sql`
   3. `stage5b-project-limit.sql`
   4. `stage6-profile-drafts.sql`
   5. `stage7-profile-limits.sql`
   6. `stage8-publish-consent.sql`
   7. `stage9-directory-search.sql`
3. Under Authentication, keep **Confirm email** turned on and set the Site URL and Redirect URLs to your site address.

### 4. Environment variables

Copy `.env.example` to `.env.local` and fill it in:

| Variable | Purpose | Secret? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL | No |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key (safe in the browser because of RLS) | No |
| `NEXT_PUBLIC_SITE_URL` | The site's public address, used for canonical links, JSON-LD and the sitemap | No |
| `GROQ_API_KEY` | Groq API key, used only on the server | **Yes** |
| `GROQ_MODEL` | Optional model override | No |

Never commit `.env.local`. Never expose the Supabase secret key or the Groq key in client code.

### 5. Run

```bash
npm run dev
```

Open http://localhost:3000.

## Featuring a student

Run this in the Supabase SQL Editor (only project admins can):

```sql
update public.profiles set is_featured = true where slug = 'the-student-slug';
```

## Project structure

```
app/
  dashboard/        private pages (profile journey, resume, projects, edit, publish)
  students/         public directory and profile pages
  api/profile/      server route that calls Groq
  sitemap.xml/, llms.txt/, robots.ts
lib/
  supabase/         browser, server and public clients
  ai/               AI schema, prompt and output cleaning
supabase/           database setup scripts, in order
proxy.ts            session refresh and dashboard protection
```

## Known limitations

- Scanned (image-only) PDFs are not supported, because there is no OCR.
- Resumes are limited to 5 MB and 10 pages.
- Each student can generate one AI draft per minute.
- Confirmation emails use Supabase's built-in sender, which has a low hourly limit. Use a custom SMTP provider for production traffic.
- Search engines may keep a copy of a page for a while after a student unpublishes.