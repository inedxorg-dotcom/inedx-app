-- =====================================================================
-- InEdX · Openings: direct contact instead of "I'm interested"
-- Each opening now carries the email and phone number of whoever posted
-- the requirement. Paid experts contact them directly; InEdX only connects.
-- The contact is kept in its own table so only PAID experts (and admins)
-- can read it. Unpaid experts never get it, even through the API.
-- Run once in Supabase → SQL Editor → New query → paste → Run. Safe to run twice.
-- =====================================================================

create table if not exists public.opening_contacts (
  opening_id uuid primary key references public.openings (id) on delete cascade,
  email      text not null check (char_length(email) between 3 and 200),
  phone      text not null check (char_length(phone) between 5 and 40)
);

alter table public.opening_contacts enable row level security;
revoke all on public.opening_contacts from anon, authenticated;
grant select on public.opening_contacts to authenticated;

drop policy if exists opening_contacts_read on public.opening_contacts;
create policy opening_contacts_read on public.opening_contacts for select to authenticated
  using (
    public.is_admin() or exists (
      select 1 from public.expert_profiles e join public.profiles p on p.id = e.profile_id
       where e.profile_id = auth.uid() and e.membership_status = 'active' and p.status = 'active'
    )
  );

-- Admin: post an opening with its contact email and phone. Returns its id.
drop function if exists public.admin_post_opening(text, text);
create or replace function public.admin_post_opening(p_title text, p_body text, p_email text, p_phone text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.is_admin() then raise exception 'Not allowed.'; end if;
  if coalesce(trim(p_email), '') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Add a valid contact email.'; end if;
  if char_length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) < 7 then raise exception 'Add a valid contact phone number.'; end if;
  insert into public.openings (title, body, created_by)
  values (trim(p_title), trim(p_body), auth.uid())
  returning id into v_id;
  insert into public.opening_contacts (opening_id, email, phone) values (v_id, lower(trim(p_email)), trim(p_phone));
  perform public.write_audit('opening_posted', 'opening', v_id::text, jsonb_build_object('title', trim(p_title)));
  return v_id;
end;
$$;

revoke execute on function public.admin_post_opening(text, text, text, text) from public, anon;
grant execute on function public.admin_post_opening(text, text, text, text) to authenticated;
