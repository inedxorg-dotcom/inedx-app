-- =====================================================================
-- InEdX · Referrals
-- Every account gets a personal invite code; new accounts remember who invited them.
-- Run once in Supabase → SQL Editor → New query → paste → Run. Safe to run twice.
-- =====================================================================

alter table public.profiles add column if not exists referral_code text;
alter table public.profiles add column if not exists referred_by uuid references public.profiles (id) on delete set null;
alter table public.profiles add column if not exists referred_at timestamptz;

-- Give every existing account a code, then make new accounts get one automatically.
update public.profiles
set referral_code = substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)
where referral_code is null;

alter table public.profiles
  alter column referral_code set default substr(replace(gen_random_uuid()::text, '-', ''), 1, 8),
  alter column referral_code set not null;

create unique index if not exists profiles_referral_code_key on public.profiles (referral_code);
create index if not exists profiles_referred_by_idx on public.profiles (referred_by);

-- Users can read their own code (existing "read own" rule). They cannot change these columns:
-- only the server (service role) records who invited whom, once, at sign-up.
