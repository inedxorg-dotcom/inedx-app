-- =====================================================================
-- InEdX · Expert activity
-- 1. Profile views (public page and verified institutions), one per viewer per day
-- 2. Search appearances (when an institution's search shows an expert)
-- 3. expert_activity(): the numbers and feed on the expert's home screen
-- Everything is written only by the server. Experts see counts and the
-- institution's city and type, never which institution looked.
-- Run once in Supabase → SQL Editor → New query → paste → Run. Safe to run twice.
-- =====================================================================

create table if not exists public.profile_views (
  id             bigint generated always as identity primary key,
  expert_id      uuid not null references public.expert_profiles (profile_id) on delete cascade,
  viewer_key     text not null check (char_length(viewer_key) between 8 and 80),  -- institution id, or a one-way hash of the visitor
  source         text not null check (source in ('institution', 'public')),
  institution_id uuid references public.institutions (id) on delete set null,
  day            date not null default (now() at time zone 'Asia/Kolkata')::date,
  created_at     timestamptz not null default now(),
  unique (expert_id, viewer_key, day)
);
create index if not exists profile_views_expert_idx on public.profile_views (expert_id, created_at desc);

create table if not exists public.search_appearances (
  expert_id      uuid not null references public.expert_profiles (profile_id) on delete cascade,
  institution_id uuid not null references public.institutions (id) on delete cascade,
  day            date not null default (now() at time zone 'Asia/Kolkata')::date,
  query          text not null default '' check (char_length(query) <= 100),
  hits           integer not null default 1,
  last_at        timestamptz not null default now(),
  primary key (expert_id, institution_id, day, query)
);
create index if not exists search_appearances_expert_idx on public.search_appearances (expert_id, last_at desc);

alter table public.profile_views enable row level security;
alter table public.search_appearances enable row level security;
revoke all on public.profile_views, public.search_appearances from anon, authenticated;
-- No policies: only the server (service role) and the functions below touch these tables.

-- Server only: count a profile view. Ignores the expert looking at their own page.
create or replace function public.record_profile_view(
  p_slug text, p_viewer_key text, p_source text, p_institution uuid, p_viewer_user uuid
)
returns void language plpgsql security definer set search_path = public as $$
declare v_expert uuid;
begin
  select e.profile_id into v_expert from public.expert_profiles e
   where e.slug = lower(p_slug) and e.membership_status = 'active' and e.is_public;
  if v_expert is null or v_expert = p_viewer_user then return; end if;
  if p_source not in ('institution', 'public') then return; end if;
  insert into public.profile_views (expert_id, viewer_key, source, institution_id)
  values (v_expert, left(p_viewer_key, 80), p_source, p_institution)
  on conflict (expert_id, viewer_key, day) do nothing;
end;
$$;

-- Server only: the experts an institution's search just showed.
create or replace function public.record_search_appearances(p_institution uuid, p_query text, p_experts uuid[])
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_institution is null or coalesce(cardinality(p_experts), 0) = 0 then return; end if;
  insert into public.search_appearances (expert_id, institution_id, query)
  select distinct x, p_institution, left(lower(trim(coalesce(p_query, ''))), 100)
    from unnest(p_experts[1:50]) x
   where exists (select 1 from public.expert_profiles e where e.profile_id = x)
  on conflict (expert_id, institution_id, day, query)
  do update set hits = public.search_appearances.hits + 1, last_at = now();
end;
$$;

-- The signed-in expert's numbers and feed (last 30 days).
create or replace function public.expert_activity()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_me    uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_feed  jsonb;
begin
  if v_me is null or not exists (select 1 from public.expert_profiles where profile_id = v_me) then
    return null;
  end if;

  select coalesce(jsonb_agg(f order by f.at desc), '[]'::jsonb) into v_feed from (
    -- a verified institution looked at the profile (city and type only)
    (select 'institution_view' as kind, max(v.created_at) as at,
            jsonb_build_object('city', coalesce(d.city, i.city), 'type', coalesce(d.kind, 'institution')) as data
       from public.profile_views v
       join public.institutions i on i.id = v.institution_id
       left join public.directory d on d.id = i.directory_id
      where v.expert_id = v_me and v.source = 'institution' and v.day > v_today - 30
      group by v.day, v.institution_id, d.city, i.city, d.kind)
    union all
    -- people who opened the public profile link, per day
    (select 'public_views', max(v.created_at), jsonb_build_object('count', count(*))
       from public.profile_views v
      where v.expert_id = v_me and v.source = 'public' and v.day > v_today - 30
      group by v.day)
    union all
    -- appeared in institutions' searches, per day, with what they searched for
    (select 'search', max(s.last_at),
            jsonb_build_object('count', sum(s.hits),
              'queries', coalesce((select jsonb_agg(q) from (
                 select distinct s2.query q from public.search_appearances s2
                  where s2.expert_id = v_me and s2.day = s.day and s2.query <> '' limit 3) qs), '[]'::jsonb))
       from public.search_appearances s
      where s.expert_id = v_me and s.day > v_today - 30
      group by s.day)
    union all
    -- requests: the institution reached out, so its name is shown
    (select 'request', r.created_at,
            jsonb_build_object('id', r.id, 'status', r.status, 'topic', r.topic, 'type', r.engagement_type,
                               'institution', i.name, 'logo', d.logo_url)
       from public.engagement_requests r
       join public.institutions i on i.id = r.institution_id
       left join public.directory d on d.id = i.directory_id
      where r.expert_id = v_me and r.created_at > now() - interval '30 days')
    union all
    (select 'verified', p.verified_at, '{}'::jsonb
       from public.profiles p where p.id = v_me and p.is_verified and p.verified_at > now() - interval '30 days')
    union all
    (select 'joined', e.membership_paid_at, '{}'::jsonb
       from public.expert_profiles e where e.profile_id = v_me and e.membership_paid_at > now() - interval '30 days')
    order by 2 desc
    limit 30
  ) f;

  return jsonb_build_object(
    'views_7d', (select count(*) from public.profile_views where expert_id = v_me and day > v_today - 7),
    'views_prev_7d', (select count(*) from public.profile_views where expert_id = v_me and day <= v_today - 7 and day > v_today - 14),
    'institution_views_30d', (select count(distinct institution_id) from public.profile_views
                               where expert_id = v_me and source = 'institution' and day > v_today - 30),
    'searches_7d', (select coalesce(sum(hits), 0) from public.search_appearances where expert_id = v_me and day > v_today - 7),
    'feed', v_feed
  );
end;
$$;

revoke execute on function public.record_profile_view(text, text, text, uuid, uuid),
  public.record_search_appearances(uuid, text, uuid[]), public.expert_activity()
  from public, anon, authenticated;
grant execute on function public.record_profile_view(text, text, text, uuid, uuid),
  public.record_search_appearances(uuid, text, uuid[]) to service_role;
grant execute on function public.expert_activity() to authenticated;

-- Keep the tables small: views and searches older than 13 months are removed.
create or replace function public.prune_activity()
returns void language sql security definer set search_path = public as $$
  delete from public.profile_views where created_at < now() - interval '13 months';
  delete from public.search_appearances where last_at < now() - interval '13 months';
$$;
revoke execute on function public.prune_activity() from public, anon, authenticated;
grant execute on function public.prune_activity() to service_role;
