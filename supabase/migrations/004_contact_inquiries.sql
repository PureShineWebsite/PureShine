create table if not exists public.contact_inquiries (
  id uuid primary key default gen_random_uuid(),
  full_name text not null
    check (char_length(btrim(full_name)) between 1 and 80),
  phone_number text not null
    check (char_length(btrim(phone_number)) between 7 and 20),
  service_required text not null
    check (char_length(btrim(service_required)) between 1 and 200),
  staff_type text not null
    check (char_length(btrim(staff_type)) between 1 and 80),
  city_area text not null default ''
    check (char_length(city_area) <= 80),
  requirement_details text not null default ''
    check (char_length(requirement_details) <= 500),
  status text not null default 'New'
    check (status in ('New', 'Contacted', 'Closed')),
  created_at timestamptz not null default now()
);

create index if not exists contact_inquiries_created_at_idx
  on public.contact_inquiries (created_at desc);

alter table public.contact_inquiries enable row level security;
revoke all on table public.contact_inquiries from anon, authenticated;
grant insert on table public.contact_inquiries to anon, authenticated;
grant select, update, delete on table public.contact_inquiries to authenticated;

drop policy if exists "Public can submit contact inquiries" on public.contact_inquiries;
create policy "Public can submit contact inquiries"
  on public.contact_inquiries for insert to anon, authenticated
  with check (status = 'New');

drop policy if exists "Admins can read contact inquiries" on public.contact_inquiries;
create policy "Admins can read contact inquiries"
  on public.contact_inquiries for select to authenticated
  using (public.is_admin());

drop policy if exists "Admins can update contact inquiries" on public.contact_inquiries;
create policy "Admins can update contact inquiries"
  on public.contact_inquiries for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete contact inquiries" on public.contact_inquiries;
create policy "Admins can delete contact inquiries"
  on public.contact_inquiries for delete to authenticated
  using (public.is_admin());

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'contact_inquiries'
  ) then
    alter publication supabase_realtime add table public.contact_inquiries;
  end if;
end;
$$;
