-- Search + filters + pagination for the public directory
create function public.search_directory(
  p_query text default null,
  p_skill text default null,
  p_year int default null,
  p_featured boolean default false,
  p_limit int default 12,
  p_offset int default 0
)
returns table (
  slug text,
  full_name text,
  headline text,
  college text,
  degree text,
  graduation_year int,
  location text,
  skills text[],
  is_featured boolean,
  total_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with q as (
    select
      case
        when nullif(btrim(p_query), '') is null then null
        else '%' || replace(replace(replace(left(btrim(p_query), 80), '\', '\\'), '%', '\%'), '_', '\_') || '%'
      end as pattern,
      lower(nullif(btrim(left(p_skill, 40)), '')) as skill
  )
  select
    p.slug,
    p.full_name,
    p.headline,
    p.college,
    p.degree,
    p.graduation_year,
    p.location,
    p.skills,
    p.is_featured,
    count(*) over () as total_count
  from public.profiles p
  cross join q
  where p.is_published = true
    and p.consent_given_at is not null
    and (
      q.pattern is null
      or p.full_name ilike q.pattern
      or p.headline ilike q.pattern
      or p.college ilike q.pattern
      or p.location ilike q.pattern
      or exists (select 1 from unnest(p.skills) s where s ilike q.pattern)
    )
    and (
      q.skill is null
      or exists (select 1 from unnest(p.skills) s where lower(s) = q.skill)
    )
    and (p_year is null or p.graduation_year = p_year)
    and (p_featured is not true or p.is_featured = true)
  order by p.is_featured desc, p.published_at desc nulls last, p.full_name asc
  limit least(greatest(coalesce(p_limit, 12), 1), 48)
  offset greatest(coalesce(p_offset, 0), 0)
$$;

-- Options for the filter dropdowns (popular skills and graduation years)
create function public.directory_facets()
returns table (kind text, value text, n bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  (
    select 'skill'::text, min(s)::text, count(*)
    from public.profiles p, unnest(p.skills) s
    where p.is_published = true and p.consent_given_at is not null
    group by lower(s)
    order by count(*) desc, lower(s)
    limit 40
  )
  union all
  (
    select 'year'::text, p.graduation_year::text, count(*)
    from public.profiles p
    where p.is_published = true
      and p.consent_given_at is not null
      and p.graduation_year is not null
    group by p.graduation_year
    order by p.graduation_year desc
    limit 12
  )
$$;

revoke execute on function public.search_directory(text, text, integer, boolean, integer, integer) from public;
revoke execute on function public.directory_facets() from public;
grant execute on function public.search_directory(text, text, integer, boolean, integer, integer) to anon, authenticated;
grant execute on function public.directory_facets() to anon, authenticated;