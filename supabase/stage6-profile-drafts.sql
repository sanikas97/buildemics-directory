-- Private table holding each student's AI-generated draft
create table public.profile_drafts (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  data jsonb,
  model text,
  generated_at timestamptz,
  last_started_at timestamptz not null default now(),

  constraint draft_is_object check (data is null or jsonb_typeof(data) = 'object'),
  constraint draft_size check (data is null or octet_length(data::text) <= 50000)
);

alter table public.profile_drafts enable row level security;

create policy "Students can read their own draft"
  on public.profile_drafts for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Students can delete their own draft"
  on public.profile_drafts for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Students can read and delete, but NOT write directly.
-- Drafts are written only through the two functions below.
revoke all on public.profile_drafts from anon, authenticated;
grant select, delete on public.profile_drafts to authenticated;

-- Step A: "may I generate now?" Allows one generation per minute per student.
create function public.claim_generation_slot()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_rows int;
begin
  if v_uid is null then
    return false;
  end if;

  insert into public.profile_drafts (user_id)
  values (v_uid)
  on conflict (user_id) do update set last_started_at = now()
  where public.profile_drafts.last_started_at < now() - interval '60 seconds';

  get diagnostics v_rows = row_count;
  return v_rows > 0;
end;
$$;

-- Step B: save the finished draft for the logged-in student only
create function public.save_profile_draft(p_data jsonb, p_model text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not logged in.';
  end if;

  update public.profile_drafts
  set data = p_data, model = left(p_model, 100), generated_at = now()
  where user_id = v_uid;

  if not found then
    raise exception 'No generation in progress.';
  end if;
end;
$$;

revoke execute on function public.claim_generation_slot() from public, anon, authenticated;
revoke execute on function public.save_profile_draft(jsonb, text) from public, anon, authenticated;
grant execute on function public.claim_generation_slot() to authenticated;
grant execute on function public.save_profile_draft(jsonb, text) to authenticated;