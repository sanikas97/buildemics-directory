-- ============ PRIVATE STORAGE BUCKET FOR RESUMES ============

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resumes', 'resumes', false, 5242880, array['application/pdf'])
on conflict (id) do nothing;

-- Students can only use the exact path:  <their user id>/resume.pdf
create policy "Students can upload their own resume"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'resumes'
    and name = (select auth.uid())::text || '/resume.pdf'
  );

create policy "Students can read their own resume"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'resumes'
    and name = (select auth.uid())::text || '/resume.pdf'
  );

create policy "Students can replace their own resume"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'resumes'
    and name = (select auth.uid())::text || '/resume.pdf'
  )
  with check (
    bucket_id = 'resumes'
    and name = (select auth.uid())::text || '/resume.pdf'
  );

create policy "Students can delete their own resume"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'resumes'
    and name = (select auth.uid())::text || '/resume.pdf'
  );

-- ============ PRIVATE TABLE THAT TRACKS EACH RESUME ============

create table public.resumes (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  file_path text not null,
  original_name text not null,
  size_bytes int not null,
  uploaded_at timestamptz not null default now(),

  constraint resume_path_matches_owner check (file_path = user_id::text || '/resume.pdf'),
  constraint resume_size_limit check (size_bytes between 1 and 5242880),
  constraint resume_name_length check (char_length(original_name) between 1 and 255)
);

alter table public.resumes enable row level security;

create policy "Students can read their own resume record"
  on public.resumes for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Students can add their own resume record"
  on public.resumes for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Students can update their own resume record"
  on public.resumes for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Students can delete their own resume record"
  on public.resumes for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Only logged-in students. The public (anon) gets no access at all.
revoke all on public.resumes from anon, authenticated;
grant select, insert, update, delete on public.resumes to authenticated;