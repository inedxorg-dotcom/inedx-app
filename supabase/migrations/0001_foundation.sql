-- =====================================================================
-- InEdX · Stage 1 · Foundation
-- Accounts, roles, institutions, reports, audit log, admin functions.
-- Run once in Supabase → SQL Editor → New query → paste → Run.
-- =====================================================================

-- ---------- Types ----------
create type public.user_role as enum ('expert', 'institution');
create type public.account_status as enum ('active', 'suspended');
create type public.institution_status as enum ('pending', 'verified', 'rejected');
create type public.report_status as enum ('open', 'resolved', 'dismissed');

-- ---------- Profiles (one per sign-in account) ----------
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  email         text not null,
  full_name     text,
  avatar_url    text,
  role          public.user_role,
  status        public.account_status not null default 'active',
  is_admin      boolean not null default false,
  is_verified   boolean not null default false,  -- blue tick, set by admin only
  verified_at   timestamptz,
  verified_by   uuid references public.profiles (id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index profiles_role_idx on public.profiles (role);
create index profiles_email_idx on public.profiles (lower(email));

-- ---------- Institutions ----------
create table public.institutions (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  city          text,
  website       text,
  email_domain  text not null,
  status        public.institution_status not null default 'pending',
  created_by    uuid references public.profiles (id),
  reviewed_by   uuid references public.profiles (id),
  reviewed_at   timestamptz,
  review_note   text,
  created_at    timestamptz not null default now()
);
create unique index institutions_domain_uidx on public.institutions (lower(email_domain));

create table public.institution_members (
  institution_id uuid not null references public.institutions (id) on delete cascade,
  profile_id     uuid not null references public.profiles (id) on delete cascade,
  designation    text,
  member_role    text not null default 'member' check (member_role in ('owner', 'member')),
  created_at     timestamptz not null default now(),
  primary key (institution_id, profile_id)
);
create index institution_members_profile_idx on public.institution_members (profile_id);

-- ---------- Reports (anyone can report a profile) ----------
create table public.reports (
  id                 uuid primary key default gen_random_uuid(),
  reporter_id        uuid not null references public.profiles (id) on delete cascade,
  target_profile_id  uuid not null references public.profiles (id) on delete cascade,
  reason             text not null check (char_length(reason) between 5 and 1000),
  status             public.report_status not null default 'open',
  created_at         timestamptz not null default now(),
  unique (reporter_id, target_profile_id, status)
);

-- ---------- Audit log (append only) ----------
create table public.audit_log (
  id           bigint generated always as identity primary key,
  actor_id     uuid references public.profiles (id) on delete set null,
  action       text not null,
  target_type  text,
  target_id    text,
  details      jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);
create index audit_log_created_idx on public.audit_log (created_at desc);

-- =====================================================================
-- Helper functions
-- =====================================================================

-- Personal email providers are not allowed for institutions.
create or replace function public.is_public_email_domain(d text)
returns boolean language sql immutable as $$
  select lower(d) = any (array[
    'gmail.com','googlemail.com','yahoo.com','yahoo.co.in','yahoo.in','ymail.com',
    'outlook.com','hotmail.com','live.com','msn.com','icloud.com','me.com',
    'rediffmail.com','aol.com','proton.me','protonmail.com','zoho.com','zohomail.in',
    'gmx.com','mail.com','yandex.com'
  ]);
$$;

-- Admin = flagged admin AND signed in with the authenticator code (aal2).
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(
    (select p.is_admin from public.profiles p where p.id = auth.uid()), false
  ) and coalesce(auth.jwt() ->> 'aal', '') = 'aal2';
$$;

create or replace function public.write_audit(p_action text, p_target_type text, p_target_id text, p_details jsonb default '{}'::jsonb)
returns void language sql security definer set search_path = public as $$
  insert into public.audit_log (actor_id, action, target_type, target_id, details)
  values (auth.uid(), p_action, p_target_type, p_target_id, coalesce(p_details, '{}'::jsonb));
$$;
revoke execute on function public.write_audit(text, text, text, jsonb) from public, anon, authenticated;

-- New sign-in account → profile row (works for Google and email OTP).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================================
-- User actions (called from the app)
-- =====================================================================

create or replace function public.become_expert()
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Please sign in again.'; end if;
  update public.profiles set role = 'expert', updated_at = now()
   where id = auth.uid() and role is null;
  if not found then raise exception 'Your account type is already set.'; end if;
  perform public.write_audit('account.role_set', 'profile', auth.uid()::text, '{"role":"expert"}');
end;
$$;

create or replace function public.register_institution(
  p_name text, p_city text, p_website text, p_designation text
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_email  text;
  v_role   public.user_role;
  v_domain text;
  v_inst   uuid;
  v_new    boolean := false;
begin
  if auth.uid() is null then raise exception 'Please sign in again.'; end if;

  select email, role into v_email, v_role from public.profiles where id = auth.uid();
  if v_role is not null then raise exception 'Your account type is already set.'; end if;

  v_domain := lower(split_part(v_email, '@', 2));
  if v_domain = '' or public.is_public_email_domain(v_domain) then
    raise exception 'Please sign up with your official institution email address.';
  end if;
  if coalesce(trim(p_name), '') = '' then raise exception 'Institution name is required.'; end if;

  select id into v_inst from public.institutions where lower(email_domain) = v_domain;
  if v_inst is null then
    insert into public.institutions (name, city, website, email_domain, created_by)
    values (trim(p_name), nullif(trim(p_city), ''), nullif(trim(p_website), ''), v_domain, auth.uid())
    returning id into v_inst;
    v_new := true;
  end if;

  insert into public.institution_members (institution_id, profile_id, designation, member_role)
  values (v_inst, auth.uid(), nullif(trim(p_designation), ''), case when v_new then 'owner' else 'member' end)
  on conflict do nothing;

  update public.profiles set role = 'institution', updated_at = now() where id = auth.uid();

  perform public.write_audit('institution.registered', 'institution', v_inst::text,
    jsonb_build_object('new', v_new, 'domain', v_domain));
  return v_inst;
end;
$$;

create or replace function public.report_profile(p_target uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Please sign in again.'; end if;
  if p_target = auth.uid() then raise exception 'You cannot report yourself.'; end if;
  insert into public.reports (reporter_id, target_profile_id, reason)
  values (auth.uid(), p_target, trim(p_reason))
  on conflict do nothing;
end;
$$;

-- =====================================================================
-- Admin actions (require is_admin(): admin flag + authenticator code)
-- =====================================================================

create or replace function public.admin_set_verified(p_profile uuid, p_value boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not allowed.'; end if;
  update public.profiles
     set is_verified = p_value,
         verified_at = case when p_value then now() else null end,
         verified_by = case when p_value then auth.uid() else null end,
         updated_at  = now()
   where id = p_profile;
  perform public.write_audit(case when p_value then 'profile.verified' else 'profile.unverified' end,
    'profile', p_profile::text);
end;
$$;

create or replace function public.admin_set_status(p_profile uuid, p_status public.account_status, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not allowed.'; end if;
  if p_profile = auth.uid() then raise exception 'You cannot change your own status.'; end if;
  if p_status = 'suspended' and coalesce(trim(p_reason), '') = '' then
    raise exception 'A reason is required to suspend an account.';
  end if;
  update public.profiles set status = p_status, updated_at = now() where id = p_profile;
  perform public.write_audit('profile.' || p_status::text, 'profile', p_profile::text,
    jsonb_build_object('reason', p_reason));
end;
$$;

create or replace function public.admin_review_institution(p_institution uuid, p_status public.institution_status, p_note text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not allowed.'; end if;
  if p_status = 'rejected' and coalesce(trim(p_note), '') = '' then
    raise exception 'A note is required to reject an institution.';
  end if;
  update public.institutions
     set status = p_status, reviewed_by = auth.uid(), reviewed_at = now(), review_note = nullif(trim(p_note), '')
   where id = p_institution;
  perform public.write_audit('institution.' || p_status::text, 'institution', p_institution::text,
    jsonb_build_object('note', p_note));
end;
$$;

create or replace function public.admin_close_report(p_report uuid, p_status public.report_status)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not allowed.'; end if;
  update public.reports set status = p_status where id = p_report;
  perform public.write_audit('report.' || p_status::text, 'report', p_report::text);
end;
$$;

-- =====================================================================
-- Security: row level security + column privileges
-- =====================================================================

alter table public.profiles            enable row level security;
alter table public.institutions        enable row level security;
alter table public.institution_members enable row level security;
alter table public.reports             enable row level security;
alter table public.audit_log           enable row level security;

-- Nobody writes these tables directly; changes go through the functions above.
revoke all on public.profiles, public.institutions, public.institution_members,
              public.reports, public.audit_log from anon, authenticated;

grant select on public.profiles, public.institutions, public.institution_members,
                public.reports, public.audit_log to authenticated;
grant update (full_name, avatar_url) on public.profiles to authenticated;

create policy "profiles: read own or admin" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "profiles: update own name/photo" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "institutions: members or admin" on public.institutions
  for select to authenticated using (
    public.is_admin() or exists (
      select 1 from public.institution_members m
       where m.institution_id = institutions.id and m.profile_id = auth.uid()
    )
  );

create policy "institution_members: own or admin" on public.institution_members
  for select to authenticated using (profile_id = auth.uid() or public.is_admin());

create policy "reports: own or admin" on public.reports
  for select to authenticated using (reporter_id = auth.uid() or public.is_admin());

create policy "audit_log: admin only" on public.audit_log
  for select to authenticated using (public.is_admin());

grant execute on function public.become_expert() to authenticated;
grant execute on function public.register_institution(text, text, text, text) to authenticated;
grant execute on function public.report_profile(uuid, text) to authenticated;
grant execute on function public.admin_set_verified(uuid, boolean) to authenticated;
grant execute on function public.admin_set_status(uuid, public.account_status, text) to authenticated;
grant execute on function public.admin_review_institution(uuid, public.institution_status, text) to authenticated;
grant execute on function public.admin_close_report(uuid, public.report_status) to authenticated;
