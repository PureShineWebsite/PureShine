-- Arabic content for the CMS.
-- Each content row gets an "ar" object holding the Arabic version of its text fields,
-- e.g. services.ar = {"title": "...", "text": "...", "intro": "...", "includes": [...], "ideal_for": [...]}.
-- Empty or missing fields fall back to the built-in Arabic text (lib/content-ar.js), then to English.
-- Package (price_options) Arabic text lives inside each option: name_ar, unit_ar, duration_ar, note_ar.

alter table public.home_banner add column if not exists ar jsonb not null default '{}'::jsonb;
alter table public.about_content add column if not exists ar jsonb not null default '{}'::jsonb;
alter table public.site_stats add column if not exists ar jsonb not null default '{}'::jsonb;
alter table public.services add column if not exists ar jsonb not null default '{}'::jsonb;
alter table public.team_page_content add column if not exists ar jsonb not null default '{}'::jsonb;
alter table public.team_profiles add column if not exists ar jsonb not null default '{}'::jsonb;

-- Only a JSON object is allowed (no arrays / strings)
do $$
declare
  t text;
begin
  foreach t in array array['home_banner', 'about_content', 'site_stats', 'services', 'team_page_content', 'team_profiles'] loop
    if not exists (
      select 1 from pg_constraint where conname = t || '_ar_is_object' and conrelid = ('public.' || t)::regclass
    ) then
      execute format('alter table public.%I add constraint %I check (jsonb_typeof(ar) = ''object'')', t, t || '_ar_is_object');
    end if;
  end loop;
end $$;
