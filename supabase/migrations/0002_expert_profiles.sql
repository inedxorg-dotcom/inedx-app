-- =====================================================================
-- InEdX · Stage 2 · Expert membership, profiles, resumes, payments
-- Experts pay ₹299 once, then build a LinkedIn-style profile.
-- =====================================================================

-- ---------- Types ----------
create type public.membership_status as enum ('pending_payment', 'active');
create type public.payment_status as enum ('created', 'paid', 'failed');

-- ---------- Shared helpers ----------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- URL-safe slug for public profile links: "Syed Luqmaan" → "syed-luqmaan".
create or replace function public.slugify(p text)
returns text language sql immutable as $$
  select trim(both '-' from regexp_replace(lower(coalesce(p, '')), '[^a-z0-9]+', '-', 'g'));
$$;

-- =====================================================================
-- Expert profile (one per expert account)
-- =====================================================================
create table public.expert_profiles (
  profile_id         uuid primary key references public.profiles (id) on delete cascade,
  slug               text not null,

  -- Membership (written only by the payment function)
  membership_status  public.membership_status not null default 'pending_payment',
  membership_paid_at timestamptz,
  profile_setup_done boolean not null default false,  -- finished or skipped the resume step

  -- Public profile
  headline           text check (char_length(headline) <= 160),
  about              text check (char_length(about) <= 3000),
  current_title      text check (char_length(current_title) <= 120),
  current_company    text check (char_length(current_company) <= 120),
  city               text check (char_length(city) <= 80),
  state              text check (char_length(state) <= 80),
  industry           text check (char_length(industry) <= 80),
  years_experience   smallint check (years_experience between 0 and 70),
  linkedin_url       text check (char_length(linkedin_url) <= 300),
  website_url        text check (char_length(website_url) <= 300),

  skills             text[] not null default '{}' check (cardinality(skills) <= 50),
  teaching_topics    text[] not null default '{}' check (cardinality(teaching_topics) <= 30),
  languages          text[] not null default '{}' check (cardinality(languages) <= 15),
  engagement_types   text[] not null default '{}' check (engagement_types <@ array[
    'guest_lecture','workshop','fdp','curriculum_review','research_guidance','mentoring',
    'placement_training','industrial_visit','hackathon_judging','advisory_board','project_guidance'
  ]::text[]),
  delivery_modes     text[] not null default '{}' check (delivery_modes <@ array['online','in_person']::text[]),
  travel_cities      text[] not null default '{}' check (cardinality(travel_cities) <= 30),
  availability       text check (char_length(availability) <= 200),
  is_public          boolean not null default true,

  -- Private: never shown on the public page
  phone              text check (char_length(phone) <= 20),
  fee_min_inr        integer check (fee_min_inr >= 0),
  fee_max_inr        integer check (fee_max_inr >= 0),
  resume_path        text,
  resume_uploaded_at timestamptz,
  resume_draft       jsonb,   -- what the AI read from the resume, before the expert reviews it

  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  check (fee_max_inr is null or fee_min_inr is null or fee_max_inr >= fee_min_inr),
  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 60)
);
create unique index expert_profiles_slug_uidx on public.expert_profiles (slug);
create index expert_profiles_membership_idx on public.expert_profiles (membership_status);
create index expert_profiles_skills_idx on public.expert_profiles using gin (skills);
create index expert_profiles_topics_idx on public.expert_profiles using gin (teaching_topics);
create trigger expert_profiles_touch before update on public.expert_profiles
  for each row execute function public.touch_updated_at();

-- ---------- Experience ----------
create table public.expert_experiences (
  id              uuid primary key default gen_random_uuid(),
  profile_id      uuid not null references public.expert_profiles (profile_id) on delete cascade,
  title           text not null check (char_length(title) between 1 and 120),
  company         text not null check (char_length(company) between 1 and 120),
  employment_type text check (char_length(employment_type) <= 40),
  location        text check (char_length(location) <= 120),
  start_date      date,
  end_date        date,
  is_current      boolean not null default false,
  description     text check (char_length(description) <= 2000),
  sort_order      smallint not null default 0,
  created_at      timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date)
);
create index expert_experiences_profile_idx on public.expert_experiences (profile_id, sort_order);

-- ---------- Education ----------
create table public.expert_education (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid not null references public.expert_profiles (profile_id) on delete cascade,
  institution text not null check (char_length(institution) between 1 and 160),
  degree      text check (char_length(degree) <= 120),
  field       text check (char_length(field) <= 120),
  start_year  smallint check (start_year between 1950 and 2100),
  end_year    smallint check (end_year between 1950 and 2100),
  grade       text check (char_length(grade) <= 40),
  description text check (char_length(description) <= 1000),
  sort_order  smallint not null default 0,
  created_at  timestamptz not null default now()
);
create index expert_education_profile_idx on public.expert_education (profile_id, sort_order);

-- ---------- Certifications ----------
create table public.expert_certifications (
  id             uuid primary key default gen_random_uuid(),
  profile_id     uuid not null references public.expert_profiles (profile_id) on delete cascade,
  name           text not null check (char_length(name) between 1 and 160),
  issuer         text check (char_length(issuer) <= 120),
  issued_on      date,
  credential_url text check (char_length(credential_url) <= 300),
  sort_order     smallint not null default 0,
  created_at     timestamptz not null default now()
);
create index expert_certifications_profile_idx on public.expert_certifications (profile_id, sort_order);

-- ---------- Highlights: college sessions, talks, publications, awards, patents ----------
create table public.expert_highlights (
  id           uuid primary key default gen_random_uuid(),
  profile_id   uuid not null references public.expert_profiles (profile_id) on delete cascade,
  kind         text not null check (kind in ('college_session','talk','publication','award','patent','other')),
  title        text not null check (char_length(title) between 1 and 200),
  organisation text check (char_length(organisation) <= 160),
  happened_on  date,
  url          text check (char_length(url) <= 300),
  description  text check (char_length(description) <= 1000),
  sort_order   smallint not null default 0,
  created_at   timestamptz not null default now()
);
create index expert_highlights_profile_idx on public.expert_highlights (profile_id, sort_order);

-- =====================================================================
-- Payments (written only by the server after Razorpay confirms)
-- =====================================================================
create sequence public.receipt_seq;

create table public.payments (
  id                  uuid primary key default gen_random_uuid(),
  profile_id          uuid references public.profiles (id) on delete set null,  -- kept as a financial record
  purpose             text not null default 'expert_membership',
  amount_paise        integer not null check (amount_paise > 0),
  currency            text not null default 'INR',
  status              public.payment_status not null default 'created',
  razorpay_order_id   text not null unique,
  razorpay_payment_id text unique,
  receipt_no          text unique,
  raw                 jsonb not null default '{}'::jsonb,
  created_at          timestamptz not null default now(),
  paid_at             timestamptz
);
create index payments_profile_idx on public.payments (profile_id, created_at desc);

-- =====================================================================
-- Functions
-- =====================================================================

-- True when the signed-in user is an active expert who has paid.
create or replace function public.is_paid_expert()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
      from public.expert_profiles e
      join public.profiles p on p.id = e.profile_id
     where e.profile_id = auth.uid()
       and e.membership_status = 'active'
       and p.role = 'expert'
       and p.status = 'active'
  );
$$;

-- Picks a free slug, adding a short suffix when the name is taken.
create or replace function public.unique_expert_slug(p_base text)
returns text language plpgsql volatile security definer set search_path = public as $$
declare
  v_base text := trim(both '-' from left(public.slugify(p_base), 50));
  v_slug text;
begin
  if char_length(v_base) < 3 then v_base := 'expert'; end if;
  v_slug := v_base;
  while exists (select 1 from public.expert_profiles where slug = v_slug) loop
    v_slug := v_base || '-' || substr(md5(random()::text), 1, 5);
  end loop;
  return v_slug;
end;
$$;
revoke execute on function public.unique_expert_slug(text) from public, anon, authenticated;

-- Choosing "expert" now also creates the expert profile (waiting for payment).
create or replace function public.become_expert()
returns void language plpgsql security definer set search_path = public as $$
declare
  v_name  text;
  v_email text;
begin
  if auth.uid() is null then raise exception 'Please sign in again.'; end if;
  update public.profiles set role = 'expert', updated_at = now()
   where id = auth.uid() and role is null
   returning full_name, email into v_name, v_email;
  if not found then raise exception 'Your account type is already set.'; end if;

  insert into public.expert_profiles (profile_id, slug)
  values (auth.uid(), public.unique_expert_slug(coalesce(nullif(trim(v_name), ''), split_part(v_email, '@', 1))))
  on conflict (profile_id) do nothing;

  perform public.write_audit('account.role_set', 'profile', auth.uid()::text, '{"role":"expert"}');
end;
$$;

-- Expert changes their public link. Returns the slug actually saved.
create or replace function public.set_expert_slug(p_slug text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_slug text := trim(both '-' from left(public.slugify(p_slug), 60));
begin
  if not public.is_paid_expert() then raise exception 'Activate your membership first.'; end if;
  if char_length(v_slug) < 3 then raise exception 'Your link must be at least 3 letters or numbers.'; end if;
  if exists (select 1 from public.expert_profiles where slug = v_slug and profile_id <> auth.uid()) then
    raise exception 'That link is already taken. Try another.';
  end if;
  update public.expert_profiles set slug = v_slug where profile_id = auth.uid();
  return v_slug;
end;
$$;

-- Called by the server (service role) after the Razorpay signature checks out.
-- Safe to call twice for the same order: the second call changes nothing.
create or replace function public.confirm_membership_payment(
  p_order_id text, p_payment_id text, p_raw jsonb default '{}'::jsonb
)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_pay public.payments;
begin
  select * into v_pay from public.payments where razorpay_order_id = p_order_id for update;
  if not found then raise exception 'Unknown order.'; end if;
  if v_pay.status = 'paid' then return v_pay.receipt_no; end if;

  update public.payments
     set status = 'paid',
         razorpay_payment_id = p_payment_id,
         paid_at = now(),
         receipt_no = 'INX-' || to_char(now() at time zone 'Asia/Kolkata', 'YYYY') || '-' ||
                      lpad(nextval('public.receipt_seq')::text, 6, '0'),
         raw = coalesce(p_raw, '{}'::jsonb)
   where id = v_pay.id
   returning * into v_pay;

  if v_pay.purpose = 'expert_membership' then
    update public.expert_profiles
       set membership_status = 'active',
           membership_paid_at = coalesce(membership_paid_at, now())
     where profile_id = v_pay.profile_id;
  end if;

  insert into public.audit_log (actor_id, action, target_type, target_id, details)
  values (v_pay.profile_id, 'payment.paid', 'payment', v_pay.id::text,
          jsonb_build_object('receipt', v_pay.receipt_no, 'amount_paise', v_pay.amount_paise));
  return v_pay.receipt_no;
end;
$$;
revoke execute on function public.confirm_membership_payment(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.confirm_membership_payment(text, text, jsonb) to service_role;

-- Public profile page. Returns only what is safe to show anyone:
-- never email, phone, fees or the resume.
create or replace function public.get_public_expert(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'slug', e.slug,
    'full_name', p.full_name,
    'avatar_url', p.avatar_url,
    'is_verified', p.is_verified,
    'headline', e.headline,
    'about', e.about,
    'current_title', e.current_title,
    'current_company', e.current_company,
    'city', e.city,
    'state', e.state,
    'industry', e.industry,
    'years_experience', e.years_experience,
    'linkedin_url', e.linkedin_url,
    'website_url', e.website_url,
    'skills', e.skills,
    'teaching_topics', e.teaching_topics,
    'languages', e.languages,
    'engagement_types', e.engagement_types,
    'delivery_modes', e.delivery_modes,
    'travel_cities', e.travel_cities,
    'availability', e.availability,
    'member_since', e.membership_paid_at,
    'experiences', coalesce((
      select jsonb_agg(to_jsonb(x) - 'profile_id' - 'created_at' order by x.is_current desc, x.start_date desc nulls last, x.sort_order)
        from public.expert_experiences x where x.profile_id = e.profile_id), '[]'::jsonb),
    'education', coalesce((
      select jsonb_agg(to_jsonb(x) - 'profile_id' - 'created_at' order by x.end_year desc nulls last, x.sort_order)
        from public.expert_education x where x.profile_id = e.profile_id), '[]'::jsonb),
    'certifications', coalesce((
      select jsonb_agg(to_jsonb(x) - 'profile_id' - 'created_at' order by x.issued_on desc nulls last, x.sort_order)
        from public.expert_certifications x where x.profile_id = e.profile_id), '[]'::jsonb),
    'highlights', coalesce((
      select jsonb_agg(to_jsonb(x) - 'profile_id' - 'created_at' order by x.happened_on desc nulls last, x.sort_order)
        from public.expert_highlights x where x.profile_id = e.profile_id), '[]'::jsonb)
  )
  from public.expert_profiles e
  join public.profiles p on p.id = e.profile_id
  where e.slug = lower(p_slug)
    and e.membership_status = 'active'
    and e.is_public
    and p.status = 'active'
    and p.role = 'expert';
$$;

-- =====================================================================
-- Security
-- =====================================================================
alter table public.expert_profiles       enable row level security;
alter table public.expert_experiences    enable row level security;
alter table public.expert_education      enable row level security;
alter table public.expert_certifications enable row level security;
alter table public.expert_highlights     enable row level security;
alter table public.payments              enable row level security;

revoke all on public.expert_profiles, public.expert_experiences, public.expert_education,
              public.expert_certifications, public.expert_highlights, public.payments
  from anon, authenticated;

-- Expert profile: read own (or admin). Edit only the profile fields, never membership or slug.
grant select on public.expert_profiles to authenticated;
grant update (
  profile_setup_done, headline, about, current_title, current_company, city, state, industry,
  years_experience, linkedin_url, website_url, skills, teaching_topics, languages, engagement_types,
  delivery_modes, travel_cities, availability, is_public, phone, fee_min_inr, fee_max_inr,
  resume_path, resume_uploaded_at, resume_draft
) on public.expert_profiles to authenticated;

create policy "expert_profiles: read own or admin" on public.expert_profiles
  for select to authenticated using (profile_id = auth.uid() or public.is_admin());
create policy "expert_profiles: paid expert edits own" on public.expert_profiles
  for update to authenticated
  using (profile_id = auth.uid() and public.is_paid_expert())
  with check (profile_id = auth.uid() and public.is_paid_expert());

-- Experience, education, certifications, highlights: paid expert manages own rows.
do $$
declare t text;
begin
  foreach t in array array['expert_experiences','expert_education','expert_certifications','expert_highlights'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format($p$create policy "%s: read own or admin" on public.%I
      for select to authenticated using (profile_id = auth.uid() or public.is_admin())$p$, t, t);
    execute format($p$create policy "%s: paid expert inserts own" on public.%I
      for insert to authenticated with check (profile_id = auth.uid() and public.is_paid_expert())$p$, t, t);
    execute format($p$create policy "%s: paid expert updates own" on public.%I
      for update to authenticated using (profile_id = auth.uid() and public.is_paid_expert())
      with check (profile_id = auth.uid() and public.is_paid_expert())$p$, t, t);
    execute format($p$create policy "%s: paid expert deletes own" on public.%I
      for delete to authenticated using (profile_id = auth.uid() and public.is_paid_expert())$p$, t, t);
  end loop;
end;
$$;

-- Payments: read own (receipts) or admin. Only the server writes.
grant select on public.payments to authenticated;
create policy "payments: read own or admin" on public.payments
  for select to authenticated using (profile_id = auth.uid() or public.is_admin());

grant execute on function public.is_paid_expert() to authenticated;
grant execute on function public.set_expert_slug(text) to authenticated;
grant execute on function public.get_public_expert(text) to anon, authenticated;

-- =====================================================================
-- File storage
-- resumes: private, <user id>/<file>, PDF or Word, max 5 MB
-- avatars: public photos, <user id>/<file>, max 2 MB
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('resumes', 'resumes', false, 5242880, array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]),
  ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "resumes: paid expert uploads own" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text and public.is_paid_expert()
  );
create policy "resumes: owner or admin reads" on storage.objects
  for select to authenticated using (
    bucket_id = 'resumes' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );
create policy "resumes: owner replaces" on storage.objects
  for update to authenticated using (
    bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "resumes: owner deletes" on storage.objects
  for delete to authenticated using (
    bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "avatars: owner uploads" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "avatars: owner replaces" on storage.objects
  for update to authenticated using (
    bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "avatars: owner deletes" on storage.objects
  for delete to authenticated using (
    bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text
  );
