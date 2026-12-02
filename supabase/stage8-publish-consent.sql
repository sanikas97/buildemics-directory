-- 1. Private history of consent decisions
create table public.consent_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  event text not null check (event in ('granted', 'withdrawn')),
  policy_version text not null default '',
  created_at timestamptz not null default now()
);

create index consent_events_user_idx on public.consent_events (user_id, created_at desc);

alter table public.consent_events enable row level security;

create policy "Students can read their own consent history"
  on public.consent_events for select
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.consent_events from anon, authenticated;
grant select on public.consent_events to authenticated;

-- 2. A published profile must have a name
alter table public.profiles
  add constraint publish_needs_name
  check (is_published = false or char_length(btrim(full_name)) > 0);

-- 3. Publish: the only way to make a profile public
create function public.publish_my_profile(p_consent boolean, p_policy_version text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles%rowtype;
begin
  if v_uid is null then
    raise exception 'Please log in.';
  end if;

  if p_consent is distinct from true then
    raise exception 'Your consent is required to publish your profile.';
  end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  if not found then
    raise exception 'Profile not found.';
  end if;

  if v_profile.is_published then
    return;
  end if;

  if btrim(v_profile.full_name) = '' then
    raise exception 'Add your name before publishing.';
  end if;
  if btrim(coalesce(v_profile.headline, '')) = '' then
    raise exception 'Add a headline before publishing.';
  end if;
  if btrim(coalesce(v_profile.bio, '')) = '' then
    raise exception 'Add a bio before publishing.';
  end if;

  update public.profiles
  set consent_given_at = now(), is_published = true
  where id = v_uid;

  insert into public.consent_events (user_id, event, policy_version)
  values (v_uid, 'granted', left(coalesce(p_policy_version, ''), 40));
end;
$$;

-- 4. Unpublish: hides the profile and withdraws consent
create function public.unpublish_my_profile()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Please log in.';
  end if;

  update public.profiles
  set is_published = false, consent_given_at = null
  where id = v_uid and is_published;

  if found then
    insert into public.consent_events (user_id, event)
    values (v_uid, 'withdrawn');
  end if;
end;
$$;

revoke execute on function public.publish_my_profile(boolean, text) from public, anon, authenticated;
revoke execute on function public.unpublish_my_profile() from public, anon, authenticated;
grant execute on function public.publish_my_profile(boolean, text) to authenticated;
grant execute on function public.unpublish_my_profile() to authenticated;

-- 5. Students can no longer set these two columns directly
revoke update (is_published, consent_given_at) on public.profiles from authenticated;