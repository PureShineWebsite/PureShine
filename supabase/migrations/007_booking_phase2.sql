-- Booking system (Phase 2)
-- 1. Workers ki list aur booking par worker assign karna (ek worker ek time par ek hi jagah)
-- 2. Admin se booking banana aur time badalna (slot full ka check yahan bhi)
-- 3. Customer reference + phone se apni booking track kare

-- 1. Workers
create table if not exists public.workers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(btrim(full_name)) between 1 and 80),
  phone_number text not null default '' check (char_length(phone_number) <= 20),
  gender text not null default 'Man' check (gender in ('Woman', 'Man')),
  service_slugs text[] not null default '{}',
  active boolean not null default true,
  notes text not null default '' check (char_length(notes) <= 300),
  created_at timestamptz not null default now()
);

alter table public.workers enable row level security;
revoke all on table public.workers from anon, authenticated;
grant select, insert, update, delete on table public.workers to authenticated;

drop policy if exists "Admins manage workers" on public.workers;
create policy "Admins manage workers"
  on public.workers for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

alter table public.contact_inquiries
  add column if not exists worker_id uuid references public.workers (id) on delete set null,
  add column if not exists source text not null default 'website';

alter table public.contact_inquiries
  drop constraint if exists contact_inquiries_source_check;
alter table public.contact_inquiries
  add constraint contact_inquiries_source_check check (source in ('website', 'admin'));

create index if not exists contact_inquiries_worker_idx
  on public.contact_inquiries (worker_id, booking_date)
  where worker_id is not null and status <> 'Cancelled';

-- Slot "08:00-10:00" ke start aur end time
create or replace function public.slot_bounds(p_slot text, out slot_start time, out slot_end time)
language sql
immutable
set search_path = ''
as $$
  select split_part(p_slot, '-', 1)::time, split_part(p_slot, '-', 2)::time;
$$;

-- Ek worker ek din mein do overlap hone wale slots mein nahi ho sakta
-- (cleaning 8-12 aur maintenance 10-12 bhi overlap maane jate hain)
create or replace function public.check_worker_available()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_new record;
begin
  if new.worker_id is null or new.booking_date is null or new.time_slot is null or new.status = 'Cancelled' then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtext('worker|' || new.worker_id::text || '|' || new.booking_date::text));
  select * into v_new from public.slot_bounds(new.time_slot);

  if exists (
    select 1
    from public.contact_inquiries i
    cross join lateral public.slot_bounds(i.time_slot) b
    where i.worker_id = new.worker_id
      and i.booking_date = new.booking_date
      and i.status <> 'Cancelled'
      and i.id <> new.id
      and b.slot_start < v_new.slot_end
      and v_new.slot_start < b.slot_end
  ) then
    raise exception 'WORKER_BUSY' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists contact_inquiries_worker_available on public.contact_inquiries;
create trigger contact_inquiries_worker_available
  before insert or update of worker_id, booking_date, time_slot, status on public.contact_inquiries
  for each row execute function public.check_worker_available();

-- Slot mein jagah hai? (p_exclude: time badalte waqt booking khud ko na gine)
create or replace function public.booking_slot_is_full(
  p_service_slug text, p_date date, p_slot text, p_exclude uuid default null
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_capacity integer;
  v_booked integer;
begin
  perform pg_advisory_xact_lock(hashtext(p_service_slug || '|' || p_date::text || '|' || p_slot));
  v_capacity := coalesce(
    (select slot_capacity from public.services where slug = p_service_slug),
    (select default_capacity from public.booking_settings where id = 1),
    3
  );
  select count(*) into v_booked
  from public.contact_inquiries
  where service_slug = p_service_slug
    and booking_date = p_date
    and time_slot = p_slot
    and status <> 'Cancelled'
    and (p_exclude is null or id <> p_exclude);
  return v_booked >= v_capacity;
end;
$$;

revoke all on function public.booking_slot_is_full(text, date, text, uuid) from public, anon, authenticated;

-- 2a. Admin se nayi booking (phone / WhatsApp wale customers)
create or replace function public.admin_create_booking(
  p_full_name text,
  p_phone_number text,
  p_service_slug text,
  p_staff_type text,
  p_booking_date date,
  p_time_slot text,
  p_address text default '',
  p_map_url text default '',
  p_city_area text default '',
  p_requirement_details text default '',
  p_status text default 'Confirmed',
  p_force boolean default false
)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_service public.services%rowtype;
  v_settings public.booking_settings%rowtype;
  v_slots text[];
  v_staff text;
  v_reference text;
begin
  if not public.is_admin() then
    raise exception 'NOT_ALLOWED' using errcode = '42501';
  end if;

  select * into v_service from public.services where slug = p_service_slug;
  if not found then
    raise exception 'SERVICE_NOT_FOUND' using errcode = 'P0001';
  end if;
  select * into v_settings from public.booking_settings where id = 1;

  v_slots := case when v_service.category = 'maintenance'
                  then v_settings.maintenance_slots else v_settings.cleaning_slots end;
  if p_booking_date is null or p_time_slot is null or not (p_time_slot = any (v_slots)) then
    raise exception 'SLOT_INVALID' using errcode = 'P0001';
  end if;

  if v_service.category = 'maintenance' then
    v_staff := 'Technician';
  elsif p_staff_type in ('Woman Cleaner', 'Man Cleaner', 'Both') then
    v_staff := p_staff_type;
  else
    raise exception 'STAFF_INVALID' using errcode = 'P0001';
  end if;

  if p_status not in ('New', 'Confirmed') then
    raise exception 'STATUS_INVALID' using errcode = 'P0001';
  end if;

  if not p_force and public.booking_slot_is_full(p_service_slug, p_booking_date, p_time_slot) then
    raise exception 'SLOT_FULL' using errcode = 'P0001';
  end if;

  v_reference := 'PS-' || nextval('public.booking_reference_seq')::text;

  insert into public.contact_inquiries (
    reference, full_name, phone_number, service_slug, service_required, staff_type,
    booking_date, time_slot, address, map_url, city_area, requirement_details, status, source
  ) values (
    v_reference, btrim(p_full_name), btrim(p_phone_number), v_service.slug, v_service.title, v_staff,
    p_booking_date, p_time_slot, btrim(coalesce(p_address, '')), btrim(coalesce(p_map_url, '')),
    btrim(coalesce(p_city_area, '')), btrim(coalesce(p_requirement_details, '')), p_status, 'admin'
  );

  return v_reference;
end;
$$;

revoke all on function public.admin_create_booking(text, text, text, text, date, text, text, text, text, text, text, boolean) from public, anon;
grant execute on function public.admin_create_booking(text, text, text, text, date, text, text, text, text, text, text, boolean) to authenticated;

-- 2b. Admin se booking ka date / time badalna
create or replace function public.admin_reschedule_booking(
  p_id uuid,
  p_booking_date date,
  p_time_slot text,
  p_force boolean default false
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_booking public.contact_inquiries%rowtype;
  v_category text;
  v_settings public.booking_settings%rowtype;
  v_slots text[];
begin
  if not public.is_admin() then
    raise exception 'NOT_ALLOWED' using errcode = '42501';
  end if;

  select * into v_booking from public.contact_inquiries where id = p_id;
  if not found then
    raise exception 'BOOKING_NOT_FOUND' using errcode = 'P0001';
  end if;

  select coalesce(category, 'cleaning') into v_category from public.services where slug = v_booking.service_slug;
  select * into v_settings from public.booking_settings where id = 1;
  v_slots := case when v_category = 'maintenance'
                  then v_settings.maintenance_slots else v_settings.cleaning_slots end;
  if p_booking_date is null or p_time_slot is null or not (p_time_slot = any (v_slots)) then
    raise exception 'SLOT_INVALID' using errcode = 'P0001';
  end if;

  if not p_force and v_booking.service_slug is not null
     and public.booking_slot_is_full(v_booking.service_slug, p_booking_date, p_time_slot, p_id) then
    raise exception 'SLOT_FULL' using errcode = 'P0001';
  end if;

  -- Assigned worker naye time par busy ho to trigger WORKER_BUSY deta hai
  update public.contact_inquiries
  set booking_date = p_booking_date, time_slot = p_time_slot
  where id = p_id;
end;
$$;

revoke all on function public.admin_reschedule_booking(uuid, date, text, boolean) from public, anon;
grant execute on function public.admin_reschedule_booking(uuid, date, text, boolean) to authenticated;

-- 3. Customer apni booking track kare: reference + phone dono sahi hon tabhi
create or replace function public.track_booking(p_reference text, p_phone_number text)
returns table (
  reference text,
  service text,
  staff_type text,
  booking_date date,
  time_slot text,
  status text,
  worker_name text,
  booked_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    i.reference,
    i.service_required,
    i.staff_type,
    i.booking_date,
    i.time_slot,
    i.status,
    -- Worker ka sirf pehla naam
    split_part(w.full_name, ' ', 1),
    i.created_at
  from public.contact_inquiries i
  left join public.workers w on w.id = i.worker_id
  where upper(btrim(i.reference)) = upper(btrim(p_reference))
    and char_length(regexp_replace(coalesce(p_phone_number, ''), '\D', '', 'g')) >= 7
    -- Number kisi bhi format mein ho (+966 5…, 05…), aakhri 9 digit milne chahiye
    and right(regexp_replace(i.phone_number, '\D', '', 'g'), 9)
      = right(regexp_replace(p_phone_number, '\D', '', 'g'), 9)
  limit 1;
$$;

revoke all on function public.track_booking(text, text) from public;
grant execute on function public.track_booking(text, text) to anon, authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'workers'
  ) then
    alter publication supabase_realtime add table public.workers;
  end if;
end;
$$;
