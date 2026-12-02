create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
revoke all on table public.admin_users from anon, authenticated;
grant select on public.admin_users to authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

drop policy if exists "Admins can read their own membership" on public.admin_users;
create policy "Admins can read their own membership"
  on public.admin_users for select to authenticated
  using (user_id = (select auth.uid()));

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'home_banner',
    'about_content',
    'site_stats',
    'services',
    'team_page_content',
    'team_profiles'
  ]
  loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('grant select on public.%I to anon, authenticated', table_name);
    execute format('grant insert, update, delete on public.%I to authenticated', table_name);
    execute format('drop policy if exists "Public can read content" on public.%I', table_name);
    execute format(
      'create policy "Public can read content" on public.%I for select to anon, authenticated using (true)',
      table_name
    );
    execute format('drop policy if exists "Admins can insert content" on public.%I', table_name);
    execute format(
      'create policy "Admins can insert content" on public.%I for insert to authenticated with check (public.is_admin())',
      table_name
    );
    execute format('drop policy if exists "Admins can update content" on public.%I', table_name);
    execute format(
      'create policy "Admins can update content" on public.%I for update to authenticated using (public.is_admin()) with check (public.is_admin())',
      table_name
    );
    execute format('drop policy if exists "Admins can delete content" on public.%I', table_name);
    execute format(
      'create policy "Admins can delete content" on public.%I for delete to authenticated using (public.is_admin())',
      table_name
    );
  end loop;
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'home_banner',
    'about_content',
    'site_stats',
    'services',
    'team_page_content',
    'team_profiles'
  ]
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = table_name
    ) then
      execute format('alter publication supabase_realtime add table public.%I', table_name);
    end if;
  end loop;
end;
$$;
