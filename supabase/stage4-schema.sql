-- ============ TABLES ============

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  slug text not null unique,
  headline text,
  bio text,
  college text,
  degree text,
  graduation_year int,
  location text,
  skills text[] not null default '{}',
  github_url text,
  linkedin_url text,
  portfolio_url text,
  is_published boolean not null default false,
  consent_given_at timestamptz,
  published_at timestamptz,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint publish_needs_consent check (is_published = false or consent_given_at is not null),
  constraint headline_length check (headline is null or char_length(headline) <= 160),
  constraint bio_length check (bio is null or char_length(bio) <= 2000),
  constraint skills_count check (cardinality(skills) <= 30),
  constraint grad_year_range check (graduation_year is null or graduation_year between 2000 and 2100),
  constraint github_url_safe check (github_url is null or github_url ~* '^https?://'),
  constraint linkedin_url_safe check (linkedin_url is null or linkedin_url ~* '^https?://'),
  constraint portfolio_url_safe check (portfolio_url is null or portfolio_url ~* '^https?://')
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text,
  tech_stack text[] not null default '{}',
  project_url text,
  repo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint title_length check (char_length(title) between 1 and 120),
  constraint description_length check (description is null or char_length(description) <= 1500),
  constraint tech_count check (cardinality(tech_stack) <= 20),
  constraint project_url_safe check (project_url is null or project_url ~* '^https?://'),
  constraint repo_url_safe check (repo_url is null or repo_url ~* '^https?://')
);

create index projects_user_id_idx on public.projects (user_id);
create index profiles_published_idx on public.profiles (is_published) where is_published;

-- ============ HELPER FUNCTIONS ============

-- Makes a clean unique URL name such as "sanika-s-a1b2c3"
create function public.generate_profile_slug(p_name text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  base text;
  candidate text;
begin
  base := trim(both '-' from lower(regexp_replace(coalesce(p_name, ''), '[^a-zA-Z0-9]+', '-', 'g')));
  base := trim(both '-' from left(base, 40));
  if base = '' then
    base := 'student';
  end if;
  loop
    candidate := base || '-' || substr(md5(random()::text || clock_timestamp()::text), 1, 6);
    exit when not exists (select 1 from public.profiles where slug = candidate);
  end loop;
  return candidate;
end;
$$;

-- Automatically creates a private, unpublished profile when someone registers
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := coalesce(new.raw_user_meta_data ->> 'full_name', '');
begin
  insert into public.profiles (id, full_name, slug)
  values (new.id, v_name, public.generate_profile_slug(v_name));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keeps updated_at current and stamps published_at when a profile goes public
create function public.handle_profile_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  if new.is_published and not old.is_published then
    new.published_at := now();
  elsif not new.is_published then
    new.published_at := null;
  end if;
  return new;
end;
$$;

create trigger profiles_before_update
  before update on public.profiles
  for each row execute function public.handle_profile_update();

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger projects_before_update
  before update on public.projects
  for each row execute function public.set_updated_at();

-- These functions are internal; nobody should call them through the API
revoke execute on function public.generate_profile_slug(text) from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ============ BACKFILL: profiles for accounts that already exist ============

insert into public.profiles (id, full_name, slug)
select
  u.id,
  coalesce(u.raw_user_meta_data ->> 'full_name', ''),
  public.generate_profile_slug(coalesce(u.raw_user_meta_data ->> 'full_name', ''))
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

-- ============ ROW LEVEL SECURITY ============

alter table public.profiles enable row level security;
alter table public.projects enable row level security;

-- profiles: students see and edit only their own row
create policy "Students can read their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Students can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- profiles: the public can read ONLY published profiles with consent
create policy "Public can read published profiles"
  on public.profiles for select
  to anon, authenticated
  using (is_published = true and consent_given_at is not null);

-- projects: students manage only their own projects
create policy "Students can read their own projects"
  on public.projects for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Students can add their own projects"
  on public.projects for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Students can update their own projects"
  on public.projects for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Students can delete their own projects"
  on public.projects for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- projects: the public can read projects ONLY of published profiles
create policy "Public can read projects of published profiles"
  on public.projects for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = projects.user_id
        and p.is_published = true
        and p.consent_given_at is not null
    )
  );

-- ============ COLUMN PERMISSIONS (who may change what) ============

revoke all on public.profiles from anon, authenticated;
revoke all on public.projects from anon, authenticated;

grant select on public.profiles to anon, authenticated;
grant select on public.projects to anon, authenticated;

-- Students may edit these columns only. Note: is_featured, id and created_at are NOT listed.
grant update (
  full_name, slug, headline, bio, college, degree, graduation_year, location,
  skills, github_url, linkedin_url, portfolio_url, is_published, consent_given_at
) on public.profiles to authenticated;

grant insert, update, delete on public.projects to authenticated;