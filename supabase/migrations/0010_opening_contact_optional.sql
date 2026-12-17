-- =====================================================================
-- InEdX · Openings: email OR phone (or both) for the contact
-- Some requirements have only a phone number, some only an email.
-- At least one is needed; experts see only what was given.
-- Run once in Supabase → SQL Editor → New query → paste → Run. Safe to run twice.
-- =====================================================================

alter table public.opening_contacts alter column email drop not null;
alter table public.opening_contacts alter column phone drop not null;
alter table public.opening_contacts drop constraint if exists opening_contacts_one_needed;
alter table public.opening_contacts add constraint opening_contacts_one_needed check (email is not null or phone is not null);

create or replace function public.admin_post_opening(p_title text, p_body text, p_email text, p_phone text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_email text := nullif(lower(trim(coalesce(p_email, ''))), '');
  v_phone text := nullif(trim(coalesce(p_phone, '')), '');
begin
  if not public.is_admin() then raise exception 'Not allowed.'; end if;
  if v_email is null and v_phone is null then raise exception 'Add a contact email or phone number.'; end if;
  if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Add a valid contact email.'; end if;
  if v_phone is not null and char_length(regexp_replace(v_phone, '\D', '', 'g')) < 7 then raise exception 'Add a valid contact phone number.'; end if;
  insert into public.openings (title, body, created_by)
  values (trim(p_title), trim(p_body), auth.uid())
  returning id into v_id;
  insert into public.opening_contacts (opening_id, email, phone) values (v_id, v_email, v_phone);
  perform public.write_audit('opening_posted', 'opening', v_id::text, jsonb_build_object('title', trim(p_title)));
  return v_id;
end;
$$;

revoke execute on function public.admin_post_opening(text, text, text, text) from public, anon;
grant execute on function public.admin_post_opening(text, text, text, text) to authenticated;
