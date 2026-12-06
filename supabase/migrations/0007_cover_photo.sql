-- =====================================================================
-- InEdX · Cover photo on expert profiles
-- Experts can put their own banner behind their profile photo.
-- Run once in Supabase → SQL Editor → New query → paste → Run. Safe to run twice.
-- =====================================================================

alter table public.expert_profiles add column if not exists cover_url text check (char_length(cover_url) <= 500);

-- Experts set their own cover (the server checks it's their own uploaded picture).
grant update (cover_url) on public.expert_profiles to authenticated;

-- Public profile now includes the cover.
create or replace function public.get_public_expert(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'slug', e.slug,
    'full_name', p.full_name,
    'avatar_url', p.avatar_url,
    'cover_url', e.cover_url,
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
