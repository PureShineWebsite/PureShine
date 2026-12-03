do $$
begin
  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'services'
      and column_name = 'featured_on_homepage'
  ) then
    alter table public.services
      add column featured_on_homepage boolean not null default false;

    update public.services
    set featured_on_homepage = true;
  end if;
end;
$$;

alter table public.services enable row level security;
grant select on public.services to anon, authenticated;
grant insert, update, delete on public.services to authenticated;

drop policy if exists "Public can read content" on public.services;
drop policy if exists "Public can read services" on public.services;
create policy "Public can read services"
  on public.services for select to anon, authenticated
  using (true);

drop policy if exists "Admins can insert content" on public.services;
drop policy if exists "Admins can update content" on public.services;
drop policy if exists "Admins can delete content" on public.services;
drop policy if exists "Admins can insert services" on public.services;
drop policy if exists "Admins can update services" on public.services;
drop policy if exists "Admins can delete services" on public.services;
create policy "Admins can insert services"
  on public.services for insert to authenticated
  with check (public.is_admin());
create policy "Admins can update services"
  on public.services for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());
create policy "Admins can delete services"
  on public.services for delete to authenticated
  using (public.is_admin());

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'services'
  ) then
    alter publication supabase_realtime add table public.services;
  end if;
end;
$$;
