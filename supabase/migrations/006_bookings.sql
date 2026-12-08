-- Booking system (Phase 1)
-- Quote form ab booking form hai: date + time slot ke saath.
-- Saare rules (chhutti, slot full, beeta hua time) yahin database mein check hote hain.
-- Time hamesha Saudi time (Asia/Riyadh) mein.

-- 1. Booking settings: ek hi row, admin panel se badalti hai
create table if not exists public.booking_settings (
  id integer primary key default 1 check (id = 1),
  -- Postgres day numbers: 0 = Sunday ... 5 = Friday, 6 = Saturday. Default: Friday chhutti
  working_days integer[] not null default '{0,1,2,3,4,6}',
  closed_dates date[] not null default '{}',
  default_capacity integer not null default 3 check (default_capacity between 1 and 50),
  booking_window_days integer not null default 30 check (booking_window_days between 1 and 90),
  cleaning_slots text[] not null default '{08:00-12:00,12:00-16:00,16:00-20:00}',
  maintenance_slots text[] not null
    default '{08:00-10:00,10:00-12:00,12:00-14:00,14:00-16:00,16:00-18:00,18:00-20:00}',
  updated_at timestamptz not null default now(),
  check (working_days <@ array[0,1,2,3,4,5,6])
);

insert into public.booking_settings (id) values (1) on conflict (id) do nothing;

alter table public.booking_settings enable row level security;
revoke all on table public.booking_settings from anon, authenticated;
grant select on table public.booking_settings to anon, authenticated;
grant update on table public.booking_settings to authenticated;

drop policy if exists "Public can read booking settings" on public.booking_settings;
create policy "Public can read booking settings"
  on public.booking_settings for select to anon, authenticated
  using (true);

drop policy if exists "Admins can update booking settings" on public.booking_settings;
create policy "Admins can update booking settings"
  on public.booking_settings for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 2. Har service ki apni capacity (khaali = default_capacity)
alter table public.services
  add column if not exists slot_capacity integer;
alter table public.services
  drop constraint if exists services_slot_capacity_check;
alter table public.services
  add constraint services_slot_capacity_check check (slot_capacity is null or slot_capacity between 1 and 50);

-- 3. Inquiries table ab bookings bhi rakhti hai
create sequence if not exists public.booking_reference_seq start 1001;

alter table public.contact_inquiries
  add column if not exists reference text,
  add column if not exists service_slug text,
  add column if not exists booking_date date,
  add column if not exists time_slot text,
  add column if not exists address text not null default '',
  add column if not exists map_url text not null default '';

alter table public.contact_inquiries
  drop constraint if exists contact_inquiries_reference_key,
  drop constraint if exists contact_inquiries_time_slot_check,
  drop constraint if exists contact_inquiries_address_check,
  drop constraint if exists contact_inquiries_map_url_check,
  drop constraint if exists contact_inquiries_status_check;

update public.contact_inquiries set status = 'Confirmed' where status = 'Contacted';
update public.contact_inquiries set status = 'Completed' where status = 'Closed';

alter table public.contact_inquiries
  add constraint contact_inquiries_reference_key unique (reference),
  add constraint contact_inquiries_time_slot_check
    check (time_slot is null or time_slot ~ '^[0-2][0-9]:[0-5][0-9]-[0-2][0-9]:[0-5][0-9]$'),
  add constraint contact_inquiries_address_check check (char_length(address) <= 200),
  add constraint contact_inquiries_map_url_check
    check (map_url = '' or (char_length(map_url) <= 500 and map_url ~ '^https://')),
  add constraint contact_inquiries_status_check
    check (status in ('New', 'Confirmed', 'Completed', 'Cancelled'));

create index if not exists contact_inquiries_booking_idx
  on public.contact_inquiries (service_slug, booking_date, time_slot)
  where status <> 'Cancelled';

-- Website ab seedha insert nahi karti, sirf create_booking() se booking banti hai
drop policy if exists "Public can submit contact inquiries" on public.contact_inquiries;
revoke insert on table public.contact_inquiries from anon, authenticated;

-- 4. Slot availability: sirf ginti batata hai, kisi customer ki details nahi
create or replace function public.booking_availability(p_service_slug text, p_from date, p_to date)
returns table (booking_date date, time_slot text, booked integer, capacity integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    i.booking_date,
    i.time_slot,
    count(*)::integer as booked,
    coalesce(
      (select s.slot_capacity from public.services s where s.slug = p_service_slug),
      (select b.default_capacity from public.booking_settings b where b.id = 1),
      3
    ) as capacity
  from public.contact_inquiries i
  where i.service_slug = p_service_slug
    and i.status <> 'Cancelled'
    and i.booking_date between p_from and least(p_to, p_from + 92)
  group by i.booking_date, i.time_slot;
$$;

revoke all on function public.booking_availability(text, date, date) from public;
grant execute on function public.booking_availability(text, date, date) to anon, authenticated;

-- 5. Booking banana: saare rules check karke reference number (PS-1001) lautata hai
create or replace function public.create_booking(
  p_full_name text,
  p_phone_number text,
  p_service_slug text,
  p_staff_type text,
  p_booking_date date,
  p_time_slot text,
  p_address text,
  p_map_url text default '',
  p_city_area text default '',
  p_requirement_details text default ''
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
  v_now timestamp := now() at time zone 'Asia/Riyadh';
  v_today date := (now() at time zone 'Asia/Riyadh')::date;
  v_slots text[];
  v_capacity integer;
  v_booked integer;
  v_staff text;
  v_reference text;
  v_phone_digits text := regexp_replace(coalesce(p_phone_number, ''), '\D', '', 'g');
begin
  select * into v_service from public.services where slug = p_service_slug;
  if not found then
    raise exception 'SERVICE_NOT_FOUND' using errcode = 'P0001';
  end if;

  select * into v_settings from public.booking_settings where id = 1;

  if p_booking_date is null
     or p_booking_date < v_today
     or p_booking_date > v_today + v_settings.booking_window_days then
    raise exception 'DATE_OUT_OF_RANGE' using errcode = 'P0001';
  end if;

  if not (extract(dow from p_booking_date)::integer = any (v_settings.working_days))
     or p_booking_date = any (v_settings.closed_dates) then
    raise exception 'DAY_CLOSED' using errcode = 'P0001';
  end if;

  v_slots := case when v_service.category = 'maintenance'
                  then v_settings.maintenance_slots
                  else v_settings.cleaning_slots end;
  if p_time_slot is null or not (p_time_slot = any (v_slots)) then
    raise exception 'SLOT_INVALID' using errcode = 'P0001';
  end if;

  -- Aaj ka slot: shuru hone ka time nikal gaya ho to band
  if p_booking_date = v_today and (v_today + split_part(p_time_slot, '-', 1)::time) <= v_now then
    raise exception 'SLOT_PASSED' using errcode = 'P0001';
  end if;

  if v_service.category = 'maintenance' then
    v_staff := 'Technician';
  elsif p_staff_type in ('Woman Cleaner', 'Man Cleaner', 'Both') then
    v_staff := p_staff_type;
  else
    raise exception 'STAFF_INVALID' using errcode = 'P0001';
  end if;

  if char_length(btrim(coalesce(p_address, ''))) < 5 then
    raise exception 'ADDRESS_REQUIRED' using errcode = 'P0001';
  end if;

  -- Spam se bachav: ek phone number se ek din mein 3 se zyada active bookings nahi
  if (select count(*) from public.contact_inquiries
      where regexp_replace(phone_number, '\D', '', 'g') = v_phone_digits
        and booking_date = p_booking_date
        and status <> 'Cancelled') >= 3 then
    raise exception 'TOO_MANY_BOOKINGS' using errcode = 'P0001';
  end if;

  -- Ek hi slot ke liye ek saath aayi bookings line mein lagti hain, taaki capacity se zyada na ho
  perform pg_advisory_xact_lock(hashtext(p_service_slug || '|' || p_booking_date::text || '|' || p_time_slot));

  v_capacity := coalesce(v_service.slot_capacity, v_settings.default_capacity);
  select count(*) into v_booked
  from public.contact_inquiries
  where service_slug = p_service_slug
    and booking_date = p_booking_date
    and time_slot = p_time_slot
    and status <> 'Cancelled';
  if v_booked >= v_capacity then
    raise exception 'SLOT_FULL' using errcode = 'P0001';
  end if;

  v_reference := 'PS-' || nextval('public.booking_reference_seq')::text;

  insert into public.contact_inquiries (
    reference, full_name, phone_number, service_slug, service_required, staff_type,
    booking_date, time_slot, address, map_url, city_area, requirement_details, status
  ) values (
    v_reference, btrim(p_full_name), btrim(p_phone_number), v_service.slug, v_service.title, v_staff,
    p_booking_date, p_time_slot, btrim(p_address), btrim(coalesce(p_map_url, '')),
    btrim(coalesce(p_city_area, '')), btrim(coalesce(p_requirement_details, '')), 'New'
  );

  return v_reference;
end;
$$;

revoke all on function public.create_booking(text, text, text, text, date, text, text, text, text, text) from public;
grant execute on function public.create_booking(text, text, text, text, date, text, text, text, text, text)
  to anon, authenticated;

grant usage on sequence public.booking_reference_seq to authenticated;

-- 6. Admin panel ko settings badalne par live update mile
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'booking_settings'
  ) then
    alter publication supabase_realtime add table public.booking_settings;
  end if;
end;
$$;
