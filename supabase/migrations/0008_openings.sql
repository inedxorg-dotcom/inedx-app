-- =====================================================================
-- InEdX · Openings
-- The InEdX team posts an opening (e.g. "Corporate trainers, Bengaluru")
-- from the admin console. Every expert sees it in the app (with a red dot
-- until they open it) and gets it by email. Paid members can tap
-- "I'm interested"; the team sees who responded.
-- Run once in Supabase → SQL Editor → New query → paste → Run. Safe to run twice.
-- =====================================================================

create table if not exists public.openings (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) between 3 and 140),
  body        text not null check (char_length(body) between 10 and 8000),
  status      text not null default 'open' check (status in ('open', 'closed')),
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  closed_at   timestamptz,
  -- email progress, written by the server
  email_total integer not null default 0,
  email_sent  integer not null default 0,
  email_note  text check (char_length(email_note) <= 300)
);
create index if not exists openings_created_idx on public.openings (created_at desc);

create table if not exists public.opening_reads (
  opening_id uuid not null references public.openings (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  read_at    timestamptz not null default now(),
  primary key (opening_id, profile_id)
);

create table if not exists public.opening_interests (
  opening_id uuid not null references public.openings (id) on delete cascade,
  profile_id uuid not null references public.expert_profiles (profile_id) on delete cascade,
  note       text not null default '' check (char_length(note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (opening_id, profile_id)
);
create index if not exists opening_interests_opening_idx on public.opening_interests (opening_id, created_at desc);

-- Who has been emailed, so a stopped send can carry on without emailing anyone twice.
create table if not exists public.opening_emails (
  opening_id uuid not null references public.openings (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  sent_at    timestamptz not null default now(),
  primary key (opening_id, profile_id)
);

alter table public.openings enable row level security;
alter table public.opening_reads enable row level security;
alter table public.opening_interests enable row level security;
alter table public.opening_emails enable row level security;
revoke all on public.openings, public.opening_reads, public.opening_interests, public.opening_emails from anon, authenticated;

-- Experts (paid or not) and admins can read openings. Changes go through the functions below.
grant select on public.openings to authenticated;
drop policy if exists openings_read on public.openings;
create policy openings_read on public.openings for select to authenticated
  using (public.is_admin() or exists (select 1 from public.expert_profiles e where e.profile_id = auth.uid()));

-- Everyone sees their own reads and responses; admins see all responses.
grant select on public.opening_reads, public.opening_interests to authenticated;
drop policy if exists opening_reads_own on public.opening_reads;
create policy opening_reads_own on public.opening_reads for select to authenticated using (profile_id = auth.uid());
drop policy if exists opening_interests_read on public.opening_interests;
create policy opening_interests_read on public.opening_interests for select to authenticated
  using (profile_id = auth.uid() or public.is_admin());
-- opening_emails: no policies, server only.

-- Admin: post an opening. Returns its id.
create or replace function public.admin_post_opening(p_title text, p_body text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.is_admin() then raise exception 'Not allowed.'; end if;
  insert into public.openings (title, body, created_by)
  values (trim(p_title), trim(p_body), auth.uid())
  returning id into v_id;
  perform public.write_audit('opening_posted', 'opening', v_id::text, jsonb_build_object('title', trim(p_title)));
  return v_id;
end;
$$;

-- Admin: close an opening (no more responses) or open it again.
create or replace function public.admin_set_opening_status(p_opening uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not allowed.'; end if;
  if p_status not in ('open', 'closed') then raise exception 'Unknown status.'; end if;
  update public.openings
     set status = p_status, closed_at = case when p_status = 'closed' then now() end
   where id = p_opening;
  if not found then raise exception 'Opening not found.'; end if;
  perform public.write_audit('opening_' || p_status, 'opening', p_opening::text, '{}'::jsonb);
end;
$$;

-- Expert: the red dot. Open openings this expert hasn't looked at yet.
create or replace function public.unread_openings()
returns integer language sql stable security definer set search_path = public as $$
  select count(*)::int from public.openings o
   where o.status = 'open'
     and exists (select 1 from public.expert_profiles e where e.profile_id = auth.uid())
     and not exists (select 1 from public.opening_reads r where r.opening_id = o.id and r.profile_id = auth.uid());
$$;

-- Expert: opened an opening.
create or replace function public.mark_opening_read(p_opening uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.expert_profiles e where e.profile_id = auth.uid()) then return; end if;
  insert into public.opening_reads (opening_id, profile_id)
  select o.id, auth.uid() from public.openings o where o.id = p_opening
  on conflict do nothing;
end;
$$;

-- Paid expert: "I'm interested" (sending again updates the message). Returns true the first time.
create or replace function public.respond_to_opening(p_opening uuid, p_note text)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_new boolean;
begin
  if not exists (
    select 1 from public.expert_profiles e join public.profiles p on p.id = e.profile_id
     where e.profile_id = auth.uid() and e.membership_status = 'active' and p.status = 'active'
  ) then raise exception 'Activate your membership to respond.'; end if;
  if not exists (select 1 from public.openings where id = p_opening and status = 'open') then
    raise exception 'This opening is closed.';
  end if;
  v_new := not exists (select 1 from public.opening_interests where opening_id = p_opening and profile_id = auth.uid());
  insert into public.opening_interests (opening_id, profile_id, note)
  values (p_opening, auth.uid(), left(trim(coalesce(p_note, '')), 2000))
  on conflict (opening_id, profile_id) do update set note = excluded.note, updated_at = now();
  return v_new;
end;
$$;

-- Expert: take back "I'm interested" while the opening is open.
create or replace function public.withdraw_from_opening(p_opening uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from public.opening_interests i
   where i.opening_id = p_opening and i.profile_id = auth.uid()
     and exists (select 1 from public.openings o where o.id = p_opening and o.status = 'open');
end;
$$;

revoke execute on function public.admin_post_opening(text, text), public.admin_set_opening_status(uuid, text),
  public.unread_openings(), public.mark_opening_read(uuid), public.respond_to_opening(uuid, text),
  public.withdraw_from_opening(uuid)
  from public, anon;
grant execute on function public.admin_post_opening(text, text), public.admin_set_opening_status(uuid, text),
  public.unread_openings(), public.mark_opening_read(uuid), public.respond_to_opening(uuid, text),
  public.withdraw_from_opening(uuid)
  to authenticated;
