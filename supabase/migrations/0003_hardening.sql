-- =====================================================================
-- InEdX · Hardening (from Supabase security and performance advisors)
-- 1. Only the right roles may call each function.
-- 2. Fixed search_path on helper functions.
-- 3. Row rules evaluate auth.uid() / is_admin() once per query, not per row.
-- =====================================================================

-- ---------- 1. Function access ----------
revoke execute on function
  public.is_admin(),
  public.is_paid_expert(),
  public.become_expert(),
  public.register_institution(text, text, text, text),
  public.report_profile(uuid, text),
  public.set_expert_slug(text),
  public.get_public_expert(text),
  public.admin_set_verified(uuid, boolean),
  public.admin_set_status(uuid, public.account_status, text),
  public.admin_review_institution(uuid, public.institution_status, text),
  public.admin_close_report(uuid, public.report_status)
from public, anon;

grant execute on function
  public.is_admin(),
  public.is_paid_expert(),
  public.become_expert(),
  public.register_institution(text, text, text, text),
  public.report_profile(uuid, text),
  public.set_expert_slug(text),
  public.get_public_expert(text),
  public.admin_set_verified(uuid, boolean),
  public.admin_set_status(uuid, public.account_status, text),
  public.admin_review_institution(uuid, public.institution_status, text),
  public.admin_close_report(uuid, public.report_status)
to authenticated;

-- Public profile pages are open to visitors who are not signed in.
grant execute on function public.get_public_expert(text) to anon;

-- New functions are not callable by everyone unless granted.
alter default privileges in schema public revoke execute on functions from public, anon;

-- ---------- 2. search_path ----------
alter function public.is_public_email_domain(text) set search_path = public;
alter function public.touch_updated_at() set search_path = public;
alter function public.slugify(text) set search_path = public;

-- ---------- 3. Row rules, evaluated once per query ----------
alter policy "profiles: read own or admin" on public.profiles
  using (id = (select auth.uid()) or (select public.is_admin()));
alter policy "profiles: update own name/photo" on public.profiles
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

alter policy "institutions: members or admin" on public.institutions
  using (
    (select public.is_admin()) or exists (
      select 1 from public.institution_members m
       where m.institution_id = institutions.id and m.profile_id = (select auth.uid())
    )
  );
alter policy "institution_members: own or admin" on public.institution_members
  using (profile_id = (select auth.uid()) or (select public.is_admin()));
alter policy "reports: own or admin" on public.reports
  using (reporter_id = (select auth.uid()) or (select public.is_admin()));
alter policy "audit_log: admin only" on public.audit_log
  using ((select public.is_admin()));

alter policy "expert_profiles: read own or admin" on public.expert_profiles
  using (profile_id = (select auth.uid()) or (select public.is_admin()));
alter policy "expert_profiles: paid expert edits own" on public.expert_profiles
  using (profile_id = (select auth.uid()) and (select public.is_paid_expert()))
  with check (profile_id = (select auth.uid()) and (select public.is_paid_expert()));

do $$
declare t text;
begin
  foreach t in array array['expert_experiences','expert_education','expert_certifications','expert_highlights'] loop
    execute format($p$alter policy "%s: read own or admin" on public.%I
      using (profile_id = (select auth.uid()) or (select public.is_admin()))$p$, t, t);
    execute format($p$alter policy "%s: paid expert inserts own" on public.%I
      with check (profile_id = (select auth.uid()) and (select public.is_paid_expert()))$p$, t, t);
    execute format($p$alter policy "%s: paid expert updates own" on public.%I
      using (profile_id = (select auth.uid()) and (select public.is_paid_expert()))
      with check (profile_id = (select auth.uid()) and (select public.is_paid_expert()))$p$, t, t);
    execute format($p$alter policy "%s: paid expert deletes own" on public.%I
      using (profile_id = (select auth.uid()) and (select public.is_paid_expert()))$p$, t, t);
  end loop;
end;
$$;

alter policy "payments: read own or admin" on public.payments
  using (profile_id = (select auth.uid()) or (select public.is_admin()));
