create function public.enforce_project_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.projects where user_id = new.user_id) >= 10 then
    raise exception 'You can add at most 10 projects.';
  end if;
  return new;
end;
$$;

create trigger projects_limit_before_insert
  before insert on public.projects
  for each row execute function public.enforce_project_limit();