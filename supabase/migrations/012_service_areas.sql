-- Service areas (postal code)
-- 1. service_areas: admin jin postal codes (Saudi, 5 digit) ko register kare, sirf wahin booking.
--    Har code ke saath city aur district ka naam (customer district type kare to bhi code mil jaye).
-- 2. area_requests: band area se "Notify me" (naam + phone), taaki area khulne par customer ko bata sakein.
-- 3. area_lookups: kis band area ka code kitni baar dhoonda gaya (agla area kahan kholna hai).
-- 4. Booking aur customer ke saath postal_code; create_booking() band area mein booking mana karta hai.
-- Website ye tables seedha nahi padhti: hamare API routes (service role) se. Admin panel apne login se.

-- 1. Areas
create table if not exists public.service_areas (
  postal_code text primary key check (postal_code ~ '^[0-9]{5}$'),
  city text not null check (char_length(btrim(city)) between 1 and 60),
  district text not null default '' check (char_length(district) <= 80),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.service_areas enable row level security;
revoke all on table public.service_areas from anon, authenticated;
grant select, insert, update, delete on table public.service_areas to authenticated;
grant select on table public.service_areas to service_role;

drop policy if exists "Admins manage service areas" on public.service_areas;
create policy "Admins manage service areas"
  on public.service_areas for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Company ka apna area (Al Jubail 35514) pehle se, taaki booking chalti rahe
insert into public.service_areas (postal_code, city, district)
values ('35514', 'Al Jubail', 'Al Merqab')
on conflict (postal_code) do nothing;

-- 2. Notify me
create table if not exists public.area_requests (
  id uuid primary key default gen_random_uuid(),
  postal_code text not null check (postal_code ~ '^[0-9]{5}$'),
  full_name text not null default '' check (char_length(full_name) <= 80),
  phone_number text not null check (phone_number ~ '^\+?[0-9 -]{7,20}$'),
  created_at timestamptz not null default now()
);

create index if not exists area_requests_code_idx on public.area_requests (postal_code, created_at desc);

alter table public.area_requests enable row level security;
revoke all on table public.area_requests from anon, authenticated;
grant select, delete on table public.area_requests to authenticated;
grant select, insert on table public.area_requests to service_role;

drop policy if exists "Admins manage area requests" on public.area_requests;
create policy "Admins manage area requests"
  on public.area_requests for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 3. Band area ke code kitni baar dhoonde gaye
create table if not exists public.area_lookups (
  postal_code text primary key check (postal_code ~ '^[0-9]{5}$'),
  lookups integer not null default 1 check (lookups >= 0),
  last_lookup_at timestamptz not null default now()
);

alter table public.area_lookups enable row level security;
revoke all on table public.area_lookups from anon, authenticated;
grant select, delete on table public.area_lookups to authenticated;
grant select, insert, update on table public.area_lookups to service_role;

drop policy if exists "Admins manage area lookups" on public.area_lookups;
create policy "Admins manage area lookups"
  on public.area_lookups for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Ginti +1 (API route band area milne par chalata hai)
create or replace function public.record_area_lookup(p_postal_code text)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  insert into public.area_lookups (postal_code)
  select p_postal_code
  where p_postal_code ~ '^[0-9]{5}$'
  on conflict (postal_code)
  do update set lookups = public.area_lookups.lookups + 1, last_lookup_at = now();
$$;

revoke all on function public.record_area_lookup(text) from public, anon, authenticated;
grant execute on function public.record_area_lookup(text) to service_role;

-- 4. Booking aur customer ka postal code
alter table public.contact_inquiries
  add column if not exists postal_code text;
alter table public.contact_inquiries
  drop constraint if exists contact_inquiries_postal_code_check;
alter table public.contact_inquiries
  add constraint contact_inquiries_postal_code_check check (postal_code is null or postal_code ~ '^[0-9]{5}$');

alter table public.customers
  add column if not exists postal_code text not null default '';
alter table public.customers
  drop constraint if exists customers_postal_code_check;
alter table public.customers
  add constraint customers_postal_code_check check (postal_code = '' or postal_code ~ '^[0-9]{5}$');
grant select (postal_code) on table public.customers to authenticated;

-- 5. create_booking: postal code ke saath (purana 13 argument wala hatao)
drop function if exists public.create_booking(uuid, text, text, text, text, date, text, text, text, text, text, text, integer);

create or replace function public.create_booking(
  p_customer_id uuid,
  p_full_name text,
  p_phone_number text,
  p_service_slug text,
  p_staff_type text,
  p_booking_date date,
  p_time_slot text,
  p_address text,
  p_map_url text default '',
  p_city_area text default '',
  p_requirement_details text default '',
  p_price_option text default '',
  p_quantity integer default 1,
  p_postal_code text default ''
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
  v_price record;
  v_postal text := btrim(coalesce(p_postal_code, ''));
  v_phone_digits text := regexp_replace(coalesce(p_phone_number, ''), '\D', '', 'g');
begin
  if p_customer_id is null or not exists (select 1 from public.customers where id = p_customer_id) then
    raise exception 'AUTH_REQUIRED' using errcode = 'P0001';
  end if;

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

  -- Sirf admin ke register kiye (aur chalu) areas mein booking
  if v_postal !~ '^[0-9]{5}$' then
    raise exception 'POSTAL_CODE_INVALID' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.service_areas where postal_code = v_postal and active) then
    raise exception 'AREA_NOT_SERVED' using errcode = 'P0001';
  end if;

  -- Package aur price (service ke packages na hon to price on quote = null)
  select * into v_price from public.price_booking(v_service.slug, p_price_option, p_quantity);

  -- Spam se bachav: ek phone number ya ek account se ek din mein 3 se zyada active bookings nahi
  if (select count(*) from public.contact_inquiries
      where (regexp_replace(phone_number, '\D', '', 'g') = v_phone_digits or customer_id = p_customer_id)
        and booking_date = p_booking_date
        and status <> 'Cancelled') >= 3 then
    raise exception 'TOO_MANY_BOOKINGS' using errcode = 'P0001';
  end if;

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
    reference, customer_id, full_name, phone_number, service_slug, service_required, staff_type,
    booking_date, time_slot, address, map_url, city_area, requirement_details, status,
    price_option, quantity, unit_price, total_amount, vat_amount, postal_code
  ) values (
    v_reference, p_customer_id, btrim(p_full_name), btrim(p_phone_number), v_service.slug, v_service.title, v_staff,
    p_booking_date, p_time_slot, btrim(p_address), btrim(coalesce(p_map_url, '')),
    btrim(coalesce(p_city_area, '')), btrim(coalesce(p_requirement_details, '')), 'New',
    v_price.option_name, v_price.quantity, v_price.unit_price, v_price.total_amount, v_price.vat_amount, v_postal
  );

  return v_reference;
end;
$$;

revoke all on function public.create_booking(uuid, text, text, text, text, date, text, text, text, text, text, text, integer, text)
  from public, anon, authenticated;
grant execute on function public.create_booking(uuid, text, text, text, text, date, text, text, text, text, text, text, integer, text)
  to service_role;

-- 6. admin_create_booking: postal code optional
drop function if exists public.admin_create_booking(text, text, text, text, date, text, text, text, text, text, text, boolean, text, integer);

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
  p_force boolean default false,
  p_price_option text default '',
  p_quantity integer default 1,
  p_postal_code text default ''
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
  v_option_name text;
  v_quantity integer;
  v_unit_price numeric;
  v_total numeric;
  v_vat numeric;
  v_postal text := btrim(coalesce(p_postal_code, ''));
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

  -- Admin phone wali booking: postal code optional, lekin ho to sahi format (area ka check nahi, admin ki marzi)
  if v_postal <> '' and v_postal !~ '^[0-9]{5}$' then
    raise exception 'POSTAL_CODE_INVALID' using errcode = 'P0001';
  end if;

  if p_status not in ('New', 'Confirmed') then
    raise exception 'STATUS_INVALID' using errcode = 'P0001';
  end if;

  if coalesce(p_price_option, '') <> '' then
    select option_name, quantity, unit_price, total_amount, vat_amount
      into v_option_name, v_quantity, v_unit_price, v_total, v_vat
    from public.price_booking(v_service.slug, p_price_option, p_quantity);
  end if;

  if not p_force and public.booking_slot_is_full(p_service_slug, p_booking_date, p_time_slot) then
    raise exception 'SLOT_FULL' using errcode = 'P0001';
  end if;

  v_reference := 'PS-' || nextval('public.booking_reference_seq')::text;

  insert into public.contact_inquiries (
    reference, full_name, phone_number, service_slug, service_required, staff_type,
    booking_date, time_slot, address, map_url, city_area, requirement_details, status, source,
    price_option, quantity, unit_price, total_amount, vat_amount, postal_code
  ) values (
    v_reference, btrim(p_full_name), btrim(p_phone_number), v_service.slug, v_service.title, v_staff,
    p_booking_date, p_time_slot, btrim(coalesce(p_address, '')), btrim(coalesce(p_map_url, '')),
    btrim(coalesce(p_city_area, '')), btrim(coalesce(p_requirement_details, '')), p_status, 'admin',
    v_option_name, v_quantity, v_unit_price, v_total, v_vat, nullif(v_postal, '')
  );

  return v_reference;
end;
$$;

revoke all on function public.admin_create_booking(text, text, text, text, date, text, text, text, text, text, text, boolean, text, integer, text)
  from public, anon;
grant execute on function public.admin_create_booking(text, text, text, text, date, text, text, text, text, text, text, boolean, text, integer, text)
  to authenticated;
