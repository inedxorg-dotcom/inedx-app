-- =====================================================================
-- InEdX · Institution network
-- 1. Directory of every institution in India (+ international), smart search
-- 2. Institution sign-up linked to the directory, auto-verification by domain
-- 3. Teams: colleagues join, an owner approves them
-- 4. Expert search for verified institutions, shortlists
-- 5. Requests: institution → expert, accept / decline with a reason
-- Run once in Supabase → SQL Editor → New query → paste → Run. Safe to run twice.
-- =====================================================================

create extension if not exists pg_trgm with schema extensions;

-- =====================================================================
-- 1. Directory
-- =====================================================================
create table if not exists public.directory (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null,
  name         text not null check (char_length(name) between 2 and 200),
  short_name   text check (char_length(short_name) <= 40),
  aliases      text[] not null default '{}' check (cardinality(aliases) <= 20),
  kind         text not null default 'college' check (kind in ('university', 'college', 'institute')),
  category     text check (char_length(category) <= 80),     -- e.g. "State Private University"
  city         text check (char_length(city) <= 80),
  district     text check (char_length(district) <= 80),
  state        text check (char_length(state) <= 80),
  country      text not null default 'India' check (char_length(country) <= 60),
  website      text check (char_length(website) <= 300),
  domains      text[] not null default '{}' check (cardinality(domains) <= 10),  -- official email domains
  aishe_code   text,
  source       text not null default 'inedx' check (source in ('aishe', 'inedx', 'user')),
  status       text not null default 'approved' check (status in ('approved', 'pending', 'rejected')),
  is_partner   boolean not null default false,               -- Founding Partner: set by admin only, with written consent
  about        text check (char_length(about) <= 2000),
  logo_url     text check (char_length(logo_url) <= 500),
  naac_grade   text check (char_length(naac_grade) <= 10),
  suggested_by uuid references public.profiles (id) on delete set null,
  search_text  text not null default '',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 2 and 90)
);
create unique index if not exists directory_slug_uidx on public.directory (slug);
create unique index if not exists directory_aishe_uidx on public.directory (aishe_code) where aishe_code is not null;
create index if not exists directory_search_idx on public.directory using gin (search_text extensions.gin_trgm_ops);
create index if not exists directory_status_idx on public.directory (status);
create index if not exists directory_domains_idx on public.directory using gin (domains);

-- Institution accounts point at their directory entry.
alter table public.institutions add column if not exists directory_id uuid references public.directory (id) on delete set null;
alter table public.institutions add column if not exists auto_verified boolean not null default false;
create index if not exists institutions_directory_idx on public.institutions (directory_id);

-- Old and new city names, so "bangalore" finds "Bengaluru".
create or replace function public.city_synonyms(p text)
returns text language sql immutable set search_path = public as $$
  select case lower(coalesce(p, ''))
    when 'bengaluru' then 'bangalore' when 'bangalore' then 'bengaluru'
    when 'mumbai' then 'bombay' when 'chennai' then 'madras' when 'kolkata' then 'calcutta'
    when 'mysuru' then 'mysore' when 'mysore' then 'mysuru' when 'gurugram' then 'gurgaon'
    when 'puducherry' then 'pondicherry' when 'thiruvananthapuram' then 'trivandrum'
    when 'kochi' then 'cochin' when 'belagavi' then 'belgaum' when 'mangaluru' then 'mangalore'
    when 'hubballi' then 'hubli' when 'kalaburagi' then 'gulbarga' when 'vadodara' then 'baroda'
    when 'prayagraj' then 'allahabad' when 'varanasi' then 'banaras' when 'pune' then 'poona'
    else '' end;
$$;

create or replace function public.directory_before_write()
returns trigger language plpgsql set search_path = public as $$
begin
  new.search_text := lower(concat_ws(' ',
    new.name, new.short_name, array_to_string(new.aliases, ' '),
    new.city, public.city_synonyms(new.city), new.district, new.state,
    case when new.country <> 'India' then new.country end));
  -- "B.M.S." should be found by "bms" too.
  new.search_text := new.search_text || ' ' || regexp_replace(new.search_text, '[.\-&,()'']', '', 'g');
  new.domains := array(select distinct lower(trim(d)) from unnest(new.domains) d where trim(d) <> '');
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists directory_before_write on public.directory;
create trigger directory_before_write before insert or update on public.directory
  for each row execute function public.directory_before_write();

create or replace function public.unique_directory_slug(p_base text)
returns text language plpgsql volatile security definer set search_path = public as $$
declare
  v_base text := trim(both '-' from left(public.slugify(p_base), 80));
  v_slug text;
begin
  if char_length(v_base) < 2 then v_base := 'institution'; end if;
  v_slug := v_base;
  while exists (select 1 from public.directory where slug = v_slug) loop
    v_slug := v_base || '-' || substr(md5(random()::text), 1, 4);
  end loop;
  return v_slug;
end;
$$;
revoke execute on function public.unique_directory_slug(text) from public, anon, authenticated;

-- Smart search for the institution picker.
-- Stage 1: every word must appear (in any order); uses the trigram index, so it's instant.
-- Stage 2: only if stage 1 finds too few, forgive typos ("manipl" → Manipal).
create or replace function public.search_directory(p_q text, p_limit int default 8)
returns table (
  id uuid, slug text, name text, short_name text, kind text, category text,
  city text, state text, country text, is_partner boolean
)
language plpgsql stable security definer set search_path = public, extensions as $$
#variable_conflict use_column
declare
  v_q     text := lower(trim(regexp_replace(coalesce(p_q, ''), '\s+', ' ', 'g')));
  v_lim   int := least(greatest(coalesce(p_limit, 8), 1), 20);
  v_pats  text[];
  v_long  text;
  v_found uuid[];
begin
  if char_length(v_q) < 2 then return; end if;
  select array_agg('%' || replace(replace(replace(x, '\', '\\'), '%', '\%'), '_', '\_') || '%' order by char_length(x) desc)
    into v_pats
    from unnest(string_to_array(regexp_replace(v_q, '[.\-&,()'']', '', 'g'), ' ')) x
   where x <> '';
  if v_pats is null then return; end if;
  v_long := v_pats[1];

  return query
  select d.id, d.slug, d.name, d.short_name, d.kind, d.category, d.city, d.state, d.country, d.is_partner
    from public.directory d
   where d.status = 'approved' and d.search_text like v_long and d.search_text like all (v_pats)
   order by
     (lower(coalesce(d.short_name, '')) = v_q) desc,
     (d.country = 'India') desc,
     (lower(d.name) like v_q || '%') desc,
     d.is_partner desc,
     (d.kind = 'university') desc,
     char_length(d.name), d.name
   limit v_lim;

  get diagnostics v_lim = row_count;
  if v_lim >= 3 or char_length(v_q) < 4 then return; end if;  -- enough exact matches: skip the slower typo search

  select coalesce(array_agg(d.id), '{}') into v_found
    from public.directory d
   where d.status = 'approved' and d.search_text like v_long and d.search_text like all (v_pats);

  return query
  select d.id, d.slug, d.name, d.short_name, d.kind, d.category, d.city, d.state, d.country, d.is_partner
    from public.directory d
   where d.status = 'approved' and v_q <% d.search_text and not (d.id = any (v_found))
   order by (d.country = 'India') desc, word_similarity(v_q, d.search_text) desc, char_length(d.name)
   limit least(greatest(coalesce(p_limit, 8), 1), 20) - v_lim;
end;
$$;

-- "Can't find your institution? Add it." Waits for admin approval.
create or replace function public.suggest_directory(p_name text, p_city text, p_state text, p_website text, p_kind text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_name text := trim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
begin
  if auth.uid() is null then raise exception 'Please sign in again.'; end if;
  if char_length(v_name) < 3 then raise exception 'Enter the institution''s full name.'; end if;
  if (select count(*) from public.directory where suggested_by = auth.uid() and status = 'pending') >= 3 then
    raise exception 'You have already added 3 institutions that are waiting for review.';
  end if;
  insert into public.directory (slug, name, kind, city, state, website, source, status, suggested_by)
  values (
    public.unique_directory_slug(v_name || ' ' || coalesce(p_city, '')),
    left(v_name, 200),
    case when p_kind in ('university', 'college', 'institute') then p_kind else 'college' end,
    nullif(left(trim(coalesce(p_city, '')), 80), ''),
    nullif(left(trim(coalesce(p_state, '')), 80), ''),
    nullif(left(trim(coalesce(p_website, '')), 300), ''),
    'user', 'pending', auth.uid()
  )
  returning id into v_id;
  perform public.write_audit('directory.suggested', 'directory', v_id::text, jsonb_build_object('name', v_name));
  return v_id;
end;
$$;

-- Public institution page: directory details + whether the institution is on InEdX.
create or replace function public.get_public_institution(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', d.id, 'slug', d.slug, 'name', d.name, 'short_name', d.short_name, 'kind', d.kind,
    'category', d.category, 'city', d.city, 'district', d.district, 'state', d.state, 'country', d.country,
    'website', d.website, 'about', d.about, 'logo_url', d.logo_url, 'naac_grade', d.naac_grade,
    'is_partner', d.is_partner,
    'on_inedx', exists (select 1 from public.institutions i where i.directory_id = d.id and i.status = 'verified')
  )
  from public.directory d
  where d.slug = lower(p_slug) and d.status = 'approved';
$$;

alter table public.directory enable row level security;
revoke all on public.directory from anon, authenticated;
grant select (id, slug, name, short_name, aliases, kind, category, city, district, state, country, website,
              status, is_partner, about, logo_url, naac_grade, created_at)
  on public.directory to anon;
grant select, update on public.directory to authenticated;  -- row rules below: approved rows, and edits by admins only

drop policy if exists "directory: approved for everyone" on public.directory;
create policy "directory: approved for everyone" on public.directory
  for select to anon, authenticated using (status = 'approved');
drop policy if exists "directory: admin reads all" on public.directory;
create policy "directory: admin reads all" on public.directory
  for select to authenticated using ((select public.is_admin()));
drop policy if exists "directory: admin edits" on public.directory;
create policy "directory: admin edits" on public.directory
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- =====================================================================
-- 2. Institution accounts ↔ directory, auto-verification
-- =====================================================================

alter table public.institution_members add column if not exists approved boolean not null default true;
alter table public.institution_members add column if not exists phone text check (char_length(phone) <= 20);

-- The verified institution the signed-in person works for (approved members only).
create or replace function public.my_institution()
returns uuid language sql stable security definer set search_path = public as $$
  select m.institution_id
    from public.institution_members m
    join public.institutions i on i.id = m.institution_id
    join public.profiles p on p.id = m.profile_id
   where m.profile_id = auth.uid() and m.approved and i.status = 'verified' and p.status = 'active'
   limit 1;
$$;

-- Does this email domain belong to this directory entry?
create or replace function public.domain_matches(p_domain text, p_domains text[])
returns boolean language sql immutable set search_path = public as $$
  select exists (
    select 1 from unnest(coalesce(p_domains, '{}')) d
     where lower(p_domain) = d or lower(p_domain) like '%.' || d
  )
  -- Student mailboxes are not staff: never auto-verify them.
  and lower(p_domain) !~ '(^|\.)(student|students|stu|alumni|learner)s?\.';
$$;

create or replace function public.register_institution_v2(
  p_directory uuid, p_designation text, p_phone text
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_email  text;
  v_role   public.user_role;
  v_domain text;
  v_dir    public.directory;
  v_inst   public.institutions;
  v_new    boolean := false;
  v_auto   boolean := false;
begin
  if auth.uid() is null then raise exception 'Please sign in again.'; end if;
  select email, role into v_email, v_role from public.profiles where id = auth.uid();
  if v_role is not null then raise exception 'Your account type is already set.'; end if;

  v_domain := lower(split_part(v_email, '@', 2));
  if v_domain = '' or public.is_public_email_domain(v_domain) then
    raise exception 'Please sign up with your official institution email address.';
  end if;
  if coalesce(trim(p_designation), '') = '' then raise exception 'Enter your designation.'; end if;

  select * into v_dir from public.directory where id = p_directory;
  if not found or (v_dir.status <> 'approved' and v_dir.suggested_by is distinct from auth.uid()) then
    raise exception 'Choose your institution from the list.';
  end if;

  select * into v_inst from public.institutions where lower(email_domain) = v_domain;
  if not found then
    v_auto := v_dir.status = 'approved' and public.domain_matches(v_domain, v_dir.domains);
    insert into public.institutions (name, city, website, email_domain, created_by, directory_id, status,
                                     auto_verified, reviewed_at, review_note)
    values (v_dir.name, v_dir.city, v_dir.website, v_domain, auth.uid(), v_dir.id,
            case when v_auto then 'verified'::public.institution_status else 'pending'::public.institution_status end,
            v_auto, case when v_auto then now() end,
            case when v_auto then 'Verified automatically: official email domain matches.' end)
    returning * into v_inst;
    v_new := true;
  elsif v_inst.directory_id is null then
    update public.institutions set directory_id = v_dir.id where id = v_inst.id returning * into v_inst;
  end if;

  insert into public.institution_members (institution_id, profile_id, designation, member_role, approved, phone)
  values (v_inst.id, auth.uid(), left(trim(p_designation), 120),
          case when v_new then 'owner' else 'member' end,
          v_new,                                   -- colleagues wait for the owner's approval
          nullif(left(trim(coalesce(p_phone, '')), 20), ''))
  on conflict do nothing;

  update public.profiles set role = 'institution', updated_at = now() where id = auth.uid();

  perform public.write_audit('institution.registered', 'institution', v_inst.id::text,
    jsonb_build_object('new', v_new, 'domain', v_domain, 'auto_verified', v_auto, 'directory', v_dir.id));
  return jsonb_build_object('institution_id', v_inst.id, 'new', v_new, 'status', v_inst.status, 'auto_verified', v_auto);
end;
$$;

-- Approving an institution also teaches the directory its email domain,
-- so the next colleague's institution is recognised automatically.
create or replace function public.admin_review_institution(p_institution uuid, p_status public.institution_status, p_note text)
returns void language plpgsql security definer set search_path = public as $$
declare v_inst public.institutions;
begin
  if not public.is_admin() then raise exception 'Not allowed.'; end if;
  if p_status = 'rejected' and coalesce(trim(p_note), '') = '' then
    raise exception 'A note is required to reject an institution.';
  end if;
  update public.institutions
     set status = p_status, reviewed_by = auth.uid(), reviewed_at = now(), review_note = nullif(trim(p_note), '')
   where id = p_institution
   returning * into v_inst;
  if p_status = 'verified' and v_inst.directory_id is not null then
    update public.directory
       set domains = array(select distinct unnest(domains || array[lower(v_inst.email_domain)])),
           status = case when status = 'pending' then 'approved' else status end
     where id = v_inst.directory_id and cardinality(domains) < 10;
  end if;
  perform public.write_audit('institution.' || p_status::text, 'institution', p_institution::text,
    jsonb_build_object('note', p_note));
end;
$$;

-- Team: everyone at my institution (any member can see the team).
create or replace function public.institution_team()
returns table (profile_id uuid, full_name text, email text, avatar_url text, designation text,
               member_role text, approved boolean, joined_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.full_name, p.email, p.avatar_url, m.designation, m.member_role, m.approved, m.created_at
    from public.institution_members m
    join public.profiles p on p.id = m.profile_id
   where m.institution_id = (select institution_id from public.institution_members where profile_id = auth.uid() limit 1)
     -- People still waiting for approval see only themselves and the administrator.
     and (m.profile_id = auth.uid() or m.member_role = 'owner'
          or exists (select 1 from public.institution_members me where me.profile_id = auth.uid() and me.approved))
   order by (m.member_role = 'owner') desc, m.approved, m.created_at;
$$;

-- Owner approves or removes a colleague.
create or replace function public.manage_team_member(p_profile uuid, p_approve boolean)
returns void language plpgsql security definer set search_path = public as $$
declare v_inst uuid;
begin
  select institution_id into v_inst from public.institution_members
   where profile_id = auth.uid() and member_role = 'owner' and approved;
  if v_inst is null then raise exception 'Only your institution''s administrator can do this.'; end if;
  if p_profile = auth.uid() then raise exception 'You cannot change your own access.'; end if;
  if not exists (select 1 from public.institution_members where institution_id = v_inst and profile_id = p_profile) then
    raise exception 'This person is not in your team.';
  end if;
  if p_approve then
    update public.institution_members set approved = true where institution_id = v_inst and profile_id = p_profile;
  else
    delete from public.institution_members where institution_id = v_inst and profile_id = p_profile;
    update public.profiles set role = null, updated_at = now() where id = p_profile and role = 'institution';
  end if;
  perform public.write_audit(case when p_approve then 'institution.member_approved' else 'institution.member_removed' end,
    'profile', p_profile::text, jsonb_build_object('institution', v_inst));
end;
$$;

-- Verified institutions edit their public page (about, website, NAAC grade).
create or replace function public.update_institution_page(p_about text, p_website text, p_naac text)
returns void language plpgsql security definer set search_path = public as $$
declare v_dir uuid;
begin
  select i.directory_id into v_dir from public.institutions i where i.id = public.my_institution();
  if v_dir is null then raise exception 'Only verified institutions can edit their page.'; end if;
  update public.directory
     set about = nullif(left(trim(coalesce(p_about, '')), 2000), ''),
         website = nullif(left(trim(coalesce(p_website, '')), 300), ''),
         naac_grade = nullif(left(upper(trim(coalesce(p_naac, ''))), 10), '')
   where id = v_dir;
  perform public.write_audit('institution.page_updated', 'directory', v_dir::text);
end;
$$;

-- =====================================================================
-- 3. Expert search (verified institutions and admins only)
-- =====================================================================
create or replace function public.search_experts(
  p_q text, p_industry text, p_city text, p_mode text, p_type text, p_verified boolean,
  p_limit int default 20, p_offset int default 0
)
returns table (
  profile_id uuid, slug text, full_name text, avatar_url text, is_verified boolean,
  headline text, current_title text, current_company text, city text, state text, industry text,
  years_experience smallint, skills text[], teaching_topics text[], engagement_types text[],
  delivery_modes text[], total bigint
)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_words text[];
begin
  if public.my_institution() is null and not public.is_admin() then
    raise exception 'Only verified institutions can search experts.';
  end if;
  v_words := array(select x from unnest(string_to_array(lower(trim(coalesce(p_q, ''))), ' ')) x where x <> '');

  return query
  with base as (
    select e.*, p.full_name as p_name, p.avatar_url as p_avatar, p.is_verified as p_verified,
           lower(concat_ws(' ', p.full_name, e.headline, e.current_title, e.current_company, e.industry, e.city,
                 e.state, public.city_synonyms(e.city), array_to_string(e.skills, ' '),
                 array_to_string(e.teaching_topics, ' '), array_to_string(e.travel_cities, ' '),
                 array_to_string(e.languages, ' '))) as hay
      from public.expert_profiles e
      join public.profiles p on p.id = e.profile_id
     where e.membership_status = 'active' and e.is_public and p.status = 'active' and p.role = 'expert'
  )
  select b.profile_id, b.slug, b.p_name, b.p_avatar, b.p_verified, b.headline, b.current_title, b.current_company,
         b.city, b.state, b.industry, b.years_experience, b.skills, b.teaching_topics, b.engagement_types,
         b.delivery_modes, count(*) over ()
    from base b
   where (cardinality(v_words) = 0 or not exists (select 1 from unnest(v_words) w where position(w in b.hay) = 0))
     and (coalesce(p_industry, '') = '' or lower(b.industry) = lower(p_industry))
     and (coalesce(p_city, '') = '' or lower(b.city) = lower(p_city) or lower(p_city) = any (select lower(c) from unnest(b.travel_cities) c)
          or public.city_synonyms(b.city) = lower(p_city))
     and (coalesce(p_mode, '') = '' or p_mode = any (b.delivery_modes))
     and (coalesce(p_type, '') = '' or p_type = any (b.engagement_types))
     and (not coalesce(p_verified, false) or b.p_verified)
   order by b.p_verified desc,
            (cardinality(v_words) > 0 and exists (
               select 1 from unnest(v_words) w
                where w = any (select lower(s) from unnest(b.skills || b.teaching_topics) s))) desc,
            (b.headline is not null) desc,
            b.membership_paid_at desc nulls last
   limit least(greatest(coalesce(p_limit, 20), 1), 50)
   offset least(greatest(coalesce(p_offset, 0), 0), 1000);
end;
$$;

-- Internal id of a public expert, for verified institutions (to send requests and save).
create or replace function public.expert_id_for_slug(p_slug text)
returns uuid language sql stable security definer set search_path = public as $$
  select e.profile_id
    from public.expert_profiles e
    join public.profiles p on p.id = e.profile_id
   where e.slug = lower(p_slug) and e.membership_status = 'active' and e.is_public and p.status = 'active'
     and (public.my_institution() is not null or public.is_admin());
$$;

-- Filter options for the search screen.
create or replace function public.expert_filter_options()
returns jsonb language sql stable security definer set search_path = public as $$
  select case when public.my_institution() is null and not public.is_admin() then '{}'::jsonb else jsonb_build_object(
    'industries', coalesce((select jsonb_agg(x order by x) from (
        select distinct e.industry x from public.expert_profiles e
         where e.membership_status = 'active' and e.is_public and coalesce(e.industry, '') <> '') s), '[]'::jsonb),
    'cities', coalesce((select jsonb_agg(x order by x) from (
        select distinct e.city x from public.expert_profiles e
         where e.membership_status = 'active' and e.is_public and coalesce(e.city, '') <> '') s), '[]'::jsonb)
  ) end;
$$;

-- =====================================================================
-- 4. Shortlists (shared by the whole institution team)
-- =====================================================================
create table if not exists public.shortlists (
  id             uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions (id) on delete cascade,
  name           text not null check (char_length(name) between 1 and 80),
  created_by     uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at     timestamptz not null default now()
);
create index if not exists shortlists_inst_idx on public.shortlists (institution_id, created_at desc);

create table if not exists public.shortlist_items (
  shortlist_id uuid not null references public.shortlists (id) on delete cascade,
  expert_id    uuid not null references public.expert_profiles (profile_id) on delete cascade,
  added_by     uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at   timestamptz not null default now(),
  primary key (shortlist_id, expert_id)
);
create index if not exists shortlist_items_expert_idx on public.shortlist_items (expert_id);

alter table public.shortlists enable row level security;
alter table public.shortlist_items enable row level security;
revoke all on public.shortlists, public.shortlist_items from anon, authenticated;
grant select, delete on public.shortlists to authenticated;
grant insert (institution_id, name) , update (name) on public.shortlists to authenticated;
grant select, insert (shortlist_id, expert_id), delete on public.shortlist_items to authenticated;

drop policy if exists "shortlists: my team" on public.shortlists;
create policy "shortlists: my team" on public.shortlists
  for all to authenticated
  using (institution_id = (select public.my_institution()))
  with check (institution_id = (select public.my_institution()));

drop policy if exists "shortlist_items: my team" on public.shortlist_items;
create policy "shortlist_items: my team" on public.shortlist_items
  for all to authenticated
  using (exists (select 1 from public.shortlists s where s.id = shortlist_id and s.institution_id = (select public.my_institution())))
  with check (exists (select 1 from public.shortlists s where s.id = shortlist_id and s.institution_id = (select public.my_institution())));

-- =====================================================================
-- 5. Requests
-- =====================================================================
create table if not exists public.engagement_requests (
  id              uuid primary key default gen_random_uuid(),
  institution_id  uuid not null references public.institutions (id) on delete cascade,
  expert_id       uuid not null references public.expert_profiles (profile_id) on delete cascade,
  created_by      uuid references public.profiles (id) on delete set null,
  engagement_type text not null check (engagement_type in (
    'guest_lecture','workshop','fdp','curriculum_review','research_guidance','mentoring',
    'placement_training','industrial_visit','hackathon_judging','advisory_board','project_guidance')),
  topic           text not null check (char_length(topic) between 3 and 160),
  details         text check (char_length(details) <= 2000),
  mode            text not null check (mode in ('online', 'in_person')),
  location        text check (char_length(location) <= 120),
  preferred_date  date,
  date_note       text check (char_length(date_note) <= 120),
  duration        text check (char_length(duration) <= 60),
  audience        text check (char_length(audience) <= 120),
  audience_size   integer check (audience_size between 1 and 100000),
  fee_offered_inr integer check (fee_offered_inr between 0 and 10000000),  -- null = to be discussed
  status          text not null default 'sent' check (status in ('sent', 'accepted', 'declined', 'withdrawn', 'completed')),
  expert_message  text check (char_length(expert_message) <= 1000),
  decline_reason  text check (decline_reason in ('dates', 'topic', 'fee', 'location', 'notice', 'other')),
  decline_note    text check (char_length(decline_note) <= 500),
  responded_at    timestamptz,
  closed_at       timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists requests_expert_idx on public.engagement_requests (expert_id, created_at desc);
create index if not exists requests_inst_idx on public.engagement_requests (institution_id, created_at desc);
-- One open request per institution per expert at a time.
create unique index if not exists requests_one_open_uidx on public.engagement_requests (institution_id, expert_id) where status = 'sent';
drop trigger if exists requests_touch on public.engagement_requests;
create trigger requests_touch before update on public.engagement_requests
  for each row execute function public.touch_updated_at();

alter table public.engagement_requests enable row level security;
revoke all on public.engagement_requests from anon, authenticated;
grant select on public.engagement_requests to authenticated;

drop policy if exists "requests: expert, team or admin" on public.engagement_requests;
create policy "requests: expert, team or admin" on public.engagement_requests
  for select to authenticated using (
    expert_id = (select auth.uid())
    or institution_id = (select public.my_institution())
    or (select public.is_admin())
  );

create or replace function public.send_request(
  p_expert uuid, p_type text, p_topic text, p_details text, p_mode text, p_location text,
  p_date date, p_date_note text, p_duration text, p_audience text, p_audience_size int, p_fee int
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_inst uuid := public.my_institution();
  v_id   uuid;
begin
  if v_inst is null then raise exception 'Only verified institutions can send requests.'; end if;
  if not exists (
    select 1 from public.expert_profiles e join public.profiles p on p.id = e.profile_id
     where e.profile_id = p_expert and e.membership_status = 'active' and e.is_public and p.status = 'active'
  ) then raise exception 'This expert is not available for requests.'; end if;
  if coalesce(trim(p_topic), '') = '' or char_length(trim(p_topic)) < 3 then raise exception 'Enter the topic.'; end if;
  if p_date is not null and p_date < (now() at time zone 'Asia/Kolkata')::date then
    raise exception 'The date can''t be in the past.';
  end if;
  if (select count(*) from public.engagement_requests
       where institution_id = v_inst and created_at > now() - interval '1 day') >= 30 then
    raise exception 'Your institution has sent 30 requests today. Please try again tomorrow.';
  end if;
  if exists (select 1 from public.engagement_requests where institution_id = v_inst and expert_id = p_expert and status = 'sent') then
    raise exception 'You already have a request waiting for this expert''s reply.';
  end if;

  insert into public.engagement_requests (
    institution_id, expert_id, created_by, engagement_type, topic, details, mode, location,
    preferred_date, date_note, duration, audience, audience_size, fee_offered_inr)
  values (
    v_inst, p_expert, auth.uid(), p_type, left(trim(p_topic), 160), nullif(left(trim(coalesce(p_details, '')), 2000), ''),
    p_mode, nullif(left(trim(coalesce(p_location, '')), 120), ''), p_date,
    nullif(left(trim(coalesce(p_date_note, '')), 120), ''), nullif(left(trim(coalesce(p_duration, '')), 60), ''),
    nullif(left(trim(coalesce(p_audience, '')), 120), ''), p_audience_size, p_fee)
  returning id into v_id;

  perform public.write_audit('request.sent', 'request', v_id::text, jsonb_build_object('expert', p_expert, 'institution', v_inst));
  return v_id;
end;
$$;

create or replace function public.respond_request(p_id uuid, p_accept boolean, p_message text, p_reason text, p_note text)
returns void language plpgsql security definer set search_path = public as $$
declare v_req public.engagement_requests;
begin
  select * into v_req from public.engagement_requests where id = p_id for update;
  if not found or v_req.expert_id is distinct from auth.uid() then raise exception 'Request not found.'; end if;
  if v_req.status <> 'sent' then raise exception 'You have already replied to this request.'; end if;

  if p_accept then
    update public.engagement_requests
       set status = 'accepted', expert_message = nullif(left(trim(coalesce(p_message, '')), 1000), ''), responded_at = now()
     where id = p_id;
  else
    if p_reason is null or p_reason not in ('dates', 'topic', 'fee', 'location', 'notice', 'other') then
      raise exception 'Choose a reason for declining.';
    end if;
    if p_reason = 'other' and char_length(trim(coalesce(p_note, ''))) < 5 then
      raise exception 'Please write a short reason.';
    end if;
    update public.engagement_requests
       set status = 'declined', decline_reason = p_reason,
           decline_note = nullif(left(trim(coalesce(p_note, '')), 500), ''), responded_at = now(), closed_at = now()
     where id = p_id;
  end if;
  perform public.write_audit(case when p_accept then 'request.accepted' else 'request.declined' end, 'request', p_id::text);
end;
$$;

-- Institution withdraws a waiting request, or marks an accepted one as done.
create or replace function public.close_request(p_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
declare v_req public.engagement_requests;
begin
  select * into v_req from public.engagement_requests where id = p_id for update;
  if not found or v_req.institution_id is distinct from public.my_institution() then raise exception 'Request not found.'; end if;
  if p_status = 'withdrawn' and v_req.status = 'sent' then
    update public.engagement_requests set status = 'withdrawn', closed_at = now() where id = p_id;
  elsif p_status = 'completed' and v_req.status = 'accepted' then
    update public.engagement_requests set status = 'completed', closed_at = now() where id = p_id;
  else
    raise exception 'This request can''t be changed now.';
  end if;
  perform public.write_audit('request.' || p_status, 'request', p_id::text);
end;
$$;

-- One request with everything each side may see. Contact details only after the expert accepts.
create or replace function public.get_request(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_req public.engagement_requests;
  v_is_expert boolean;
  v_is_team boolean;
  v_open boolean;
begin
  select * into v_req from public.engagement_requests where id = p_id;
  if not found then return null; end if;
  v_is_expert := coalesce(v_req.expert_id = auth.uid(), false);
  v_is_team := coalesce(v_req.institution_id = public.my_institution(), false);
  if not (v_is_expert or v_is_team or public.is_admin()) then return null; end if;
  v_open := v_req.status in ('accepted', 'completed');

  return to_jsonb(v_req) || jsonb_build_object(
    'viewer', case when v_is_expert then 'expert' else 'institution' end,
    'institution', (
      select jsonb_build_object('name', i.name, 'city', i.city, 'slug', d.slug, 'logo_url', d.logo_url,
                                'is_partner', coalesce(d.is_partner, false))
        from public.institutions i left join public.directory d on d.id = i.directory_id
       where i.id = v_req.institution_id),
    'requester', (
      select jsonb_build_object('name', p.full_name, 'designation', m.designation,
                                'email', case when v_open or not v_is_expert then p.email end,
                                'phone', case when v_open or not v_is_expert then m.phone end)
        from public.profiles p left join public.institution_members m on m.profile_id = p.id and m.institution_id = v_req.institution_id
       where p.id = v_req.created_by),
    'expert', (
      select jsonb_build_object('name', p.full_name, 'slug', e.slug, 'avatar_url', p.avatar_url, 'is_verified', p.is_verified,
                                'headline', e.headline,
                                'email', case when v_open or v_is_expert then p.email end,
                                'phone', case when v_open or v_is_expert then e.phone end)
        from public.expert_profiles e join public.profiles p on p.id = e.profile_id
       where e.profile_id = v_req.expert_id)
  );
end;
$$;

-- Lists for each side's Requests screen.
create or replace function public.list_requests(p_scope text)
returns table (
  id uuid, status text, engagement_type text, topic text, mode text, preferred_date date, date_note text,
  created_at timestamptz, responded_at timestamptz,
  other_name text, other_sub text, other_avatar text, other_verified boolean, other_slug text
)
language sql stable security definer set search_path = public as $$
  select r.id, r.status, r.engagement_type, r.topic, r.mode, r.preferred_date, r.date_note, r.created_at, r.responded_at,
         case when p_scope = 'expert' then i.name else ep.full_name end,
         case when p_scope = 'expert' then i.city else e.headline end,
         case when p_scope = 'expert' then d.logo_url else ep.avatar_url end,
         case when p_scope = 'expert' then i.status = 'verified' else ep.is_verified end,
         case when p_scope = 'expert' then d.slug else e.slug end
    from public.engagement_requests r
    join public.institutions i on i.id = r.institution_id
    left join public.directory d on d.id = i.directory_id
    join public.expert_profiles e on e.profile_id = r.expert_id
    join public.profiles ep on ep.id = r.expert_id
   where (p_scope = 'expert' and r.expert_id = auth.uid())
      or (p_scope = 'institution' and r.institution_id = public.my_institution())
   order by (r.status = 'sent') desc, r.created_at desc
   limit 200;
$$;

-- =====================================================================
-- Function access
-- =====================================================================
revoke execute on function
  public.search_directory(text, int), public.suggest_directory(text, text, text, text, text),
  public.get_public_institution(text), public.my_institution(), public.register_institution_v2(uuid, text, text),
  public.institution_team(), public.manage_team_member(uuid, boolean), public.update_institution_page(text, text, text),
  public.search_experts(text, text, text, text, text, boolean, int, int), public.expert_filter_options(),
  public.expert_id_for_slug(text),
  public.send_request(uuid, text, text, text, text, text, date, text, text, text, int, int),
  public.respond_request(uuid, boolean, text, text, text), public.close_request(uuid, text),
  public.get_request(uuid), public.list_requests(text)
from public, anon;

grant execute on function public.search_directory(text, int), public.get_public_institution(text) to anon, authenticated;
grant execute on function
  public.suggest_directory(text, text, text, text, text), public.my_institution(),
  public.register_institution_v2(uuid, text, text), public.institution_team(), public.manage_team_member(uuid, boolean),
  public.update_institution_page(text, text, text),
  public.search_experts(text, text, text, text, text, boolean, int, int), public.expert_filter_options(),
  public.expert_id_for_slug(text),
  public.send_request(uuid, text, text, text, text, text, date, text, text, text, int, int),
  public.respond_request(uuid, boolean, text, text, text), public.close_request(uuid, text),
  public.get_request(uuid), public.list_requests(text)
to authenticated;

-- Institutions now sign up through register_institution_v2 (linked to the directory).
revoke execute on function public.register_institution(text, text, text, text) from authenticated;

-- Logos: public pictures, uploaded by the server after checking the person's institution.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
