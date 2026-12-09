-- Pricing (Phase 1 + 2)
-- 1. Har service ke packages (price_options): naam, price, MRP (kata hua), unit (per hour / per AC), duration
--    Khaali list = "Price on quote" (pehle jaisa).
-- 2. VAT % booking settings mein. Saare prices VAT ke saath (inclusive) hote hain, jaisa Saudi mein zaroori hai.
-- 3. Booking ke saath uska price save hota hai (baad mein price badle to purani booking ka amount nahi badalta).
-- 4. Price database mein calculate hota hai (create_booking), browser se bheja price kabhi use nahi hota.

-- 1. Packages
alter table public.services
  add column if not exists price_options jsonb not null default '[]'::jsonb;

-- Package list sahi format mein hai? (admin panel bhi yahi check karta hai)
create or replace function public.valid_price_options(p_options jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_option jsonb;
  v_ids text[] := '{}';
  v_price numeric;
  v_mrp numeric;
  v_max numeric;
begin
  if p_options is null or jsonb_typeof(p_options) <> 'array' or jsonb_array_length(p_options) > 20 then
    return false;
  end if;

  for v_option in select value from jsonb_array_elements(p_options) loop
    if jsonb_typeof(v_option) <> 'object'
       or coalesce(v_option->>'id', '') !~ '^[a-z0-9-]{1,40}$'
       or v_option->>'id' = any (v_ids)
       or char_length(btrim(coalesce(v_option->>'name', ''))) not between 1 and 80
       or jsonb_typeof(v_option->'price') is distinct from 'number'
       or char_length(coalesce(v_option->>'unit', '')) > 20
       or char_length(coalesce(v_option->>'duration', '')) > 30
       or char_length(coalesce(v_option->>'note', '')) > 120 then
      return false;
    end if;
    v_ids := v_ids || (v_option->>'id');

    v_price := (v_option->>'price')::numeric;
    if v_price < 0 or v_price > 1000000 then
      return false;
    end if;

    if v_option ? 'mrp' and jsonb_typeof(v_option->'mrp') <> 'null' then
      if jsonb_typeof(v_option->'mrp') <> 'number' then
        return false;
      end if;
      v_mrp := (v_option->>'mrp')::numeric;
      if v_mrp <= v_price or v_mrp > 1000000 then
        return false;
      end if;
    end if;

    if v_option ? 'max_qty' and jsonb_typeof(v_option->'max_qty') <> 'null' then
      if jsonb_typeof(v_option->'max_qty') <> 'number' then
        return false;
      end if;
      v_max := (v_option->>'max_qty')::numeric;
      if v_max < 1 or v_max > 50 or v_max <> trunc(v_max) then
        return false;
      end if;
    end if;
  end loop;

  return true;
exception when others then
  return false;
end;
$$;

alter table public.services
  drop constraint if exists services_price_options_check;
alter table public.services
  add constraint services_price_options_check check (public.valid_price_options(price_options));

-- 2. VAT
alter table public.booking_settings
  add column if not exists vat_percent numeric(5, 2) not null default 15;
alter table public.booking_settings
  drop constraint if exists booking_settings_vat_percent_check;
alter table public.booking_settings
  add constraint booking_settings_vat_percent_check check (vat_percent between 0 and 50);

-- 3. Booking ka price
alter table public.contact_inquiries
  add column if not exists price_option text,
  add column if not exists quantity integer,
  add column if not exists unit_price numeric(10, 2),
  add column if not exists total_amount numeric(10, 2),
  add column if not exists vat_amount numeric(10, 2);

alter table public.contact_inquiries
  drop constraint if exists contact_inquiries_price_check;
alter table public.contact_inquiries
  add constraint contact_inquiries_price_check check (
    (quantity is null or quantity between 1 and 50)
    and (unit_price is null or unit_price >= 0)
    and (total_amount is null or total_amount between 0 and 10000000)
    and (vat_amount is null or vat_amount >= 0)
    and (price_option is null or char_length(price_option) <= 80)
  );

-- 4. Package + quantity se price (dono booking functions yahi use karte hain)
-- Service ke packages na hon to sab null (price on quote).
create or replace function public.price_booking(
  p_service_slug text,
  p_option_id text,
  p_quantity integer,
  out option_name text,
  out quantity integer,
  out unit_price numeric,
  out total_amount numeric,
  out vat_amount numeric
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_options jsonb;
  v_option jsonb;
  v_vat numeric;
  v_max integer;
begin
  select price_options into v_options from public.services where slug = p_service_slug;
  if v_options is null or jsonb_array_length(v_options) = 0 then
    return;
  end if;

  select value into v_option
  from jsonb_array_elements(v_options)
  where value->>'id' = coalesce(p_option_id, '')
  limit 1;
  if v_option is null then
    raise exception 'PRICE_OPTION_INVALID' using errcode = 'P0001';
  end if;

  -- Unit wala package (per hour, per AC) hi quantity leta hai
  if coalesce(v_option->>'unit', '') = '' then
    quantity := 1;
  else
    v_max := coalesce((v_option->>'max_qty')::numeric::integer, 10);
    if p_quantity is null or p_quantity < 1 or p_quantity > v_max then
      raise exception 'QUANTITY_INVALID' using errcode = 'P0001';
    end if;
    quantity := p_quantity;
  end if;

  select coalesce(vat_percent, 15) into v_vat from public.booking_settings where id = 1;

  option_name := btrim(v_option->>'name');
  unit_price := round((v_option->>'price')::numeric, 2);
  total_amount := round(unit_price * quantity, 2);
  -- Price VAT ke saath hai: usme se VAT ka hissa
  vat_amount := round(total_amount - total_amount / (1 + coalesce(v_vat, 0) / 100), 2);
end;
$$;

revoke all on function public.price_booking(text, text, integer) from public, anon, authenticated;

-- 5. create_booking: package + quantity ke saath (purana 11 argument wala hatao)
drop function if exists public.create_booking(uuid, text, text, text, text, date, text, text, text, text, text);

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
  p_quantity integer default 1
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
    price_option, quantity, unit_price, total_amount, vat_amount
  ) values (
    v_reference, p_customer_id, btrim(p_full_name), btrim(p_phone_number), v_service.slug, v_service.title, v_staff,
    p_booking_date, p_time_slot, btrim(p_address), btrim(coalesce(p_map_url, '')),
    btrim(coalesce(p_city_area, '')), btrim(coalesce(p_requirement_details, '')), 'New',
    v_price.option_name, v_price.quantity, v_price.unit_price, v_price.total_amount, v_price.vat_amount
  );

  return v_reference;
end;
$$;

revoke all on function public.create_booking(uuid, text, text, text, text, date, text, text, text, text, text, text, integer)
  from public, anon, authenticated;
grant execute on function public.create_booking(uuid, text, text, text, text, date, text, text, text, text, text, text, integer)
  to service_role;

-- 6. admin_create_booking: package chunna optional (khaali = price baad mein / quote)
drop function if exists public.admin_create_booking(text, text, text, text, date, text, text, text, text, text, text, boolean);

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
  p_quantity integer default 1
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
    price_option, quantity, unit_price, total_amount, vat_amount
  ) values (
    v_reference, btrim(p_full_name), btrim(p_phone_number), v_service.slug, v_service.title, v_staff,
    p_booking_date, p_time_slot, btrim(coalesce(p_address, '')), btrim(coalesce(p_map_url, '')),
    btrim(coalesce(p_city_area, '')), btrim(coalesce(p_requirement_details, '')), p_status, 'admin',
    v_option_name, v_quantity, v_unit_price, v_total, v_vat
  );

  return v_reference;
end;
$$;

revoke all on function public.admin_create_booking(text, text, text, text, date, text, text, text, text, text, text, boolean, text, integer)
  from public, anon;
grant execute on function public.admin_create_booking(text, text, text, text, date, text, text, text, text, text, text, boolean, text, integer)
  to authenticated;
