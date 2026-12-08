-- Customer accounts (sign up / sign in)
-- Login hamara apna server karta hai: password scrypt hash hota hai, session ek JWT (httpOnly cookie) hai.
-- Ye table sirf server ki service role key se padhi/likhi jaati hai; browser (anon) ko koi access nahi.
-- Booking ab sirf signed-in customer kar sakta hai: create_booking() ab anon ko nahi milta.

-- 1. Customers
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null
    check (char_length(btrim(full_name)) between 1 and 80),
  email text not null
    check (char_length(email) <= 120 and email ~* '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$'),
  phone_number text not null
    check (phone_number ~ '^\+?[0-9 -]{7,20}$'),
  password_hash text not null,
  address text not null default '' check (char_length(address) <= 200),
  city_area text not null default '' check (char_length(city_area) <= 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists customers_email_key on public.customers (lower(email));

alter table public.customers enable row level security;
revoke all on table public.customers from anon, authenticated;
-- Admin panel customers dekh sake (password_hash column nahi)
grant select (id, full_name, email, phone_number, address, city_area, created_at, updated_at)
  on table public.customers to authenticated;

drop policy if exists "Admins can read customers" on public.customers;
create policy "Admins can read customers"
  on public.customers for select to authenticated
  using (public.is_admin());

-- 2. Booking kis customer ki hai
alter table public.contact_inquiries
  add column if not exists customer_id uuid references public.customers (id) on delete set null;

create index if not exists contact_inquiries_customer_idx
  on public.contact_inquiries (customer_id, created_at desc)
  where customer_id is not null;

-- 3. create_booking: purana (anon wala) version hatao, naya customer_id ke saath
drop function if exists public.create_booking(text, text, text, text, date, text, text, text, text, text);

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
    booking_date, time_slot, address, map_url, city_area, requirement_details, status
  ) values (
    v_reference, p_customer_id, btrim(p_full_name), btrim(p_phone_number), v_service.slug, v_service.title, v_staff,
    p_booking_date, p_time_slot, btrim(p_address), btrim(coalesce(p_map_url, '')),
    btrim(coalesce(p_city_area, '')), btrim(coalesce(p_requirement_details, '')), 'New'
  );

  return v_reference;
end;
$$;

-- 4. Server (service role) ke liye sirf zaroori permissions
-- (is project mein service_role ko nayi tables par apne aap access nahi milta)
grant select, insert, update on table public.customers to service_role;
-- /account page: customer ki apni bookings aur worker ka naam
grant select on table public.contact_inquiries to service_role;
grant select on table public.workers to service_role;

-- Sirf hamara server (service role) booking bana sakta hai, wo bhi JWT check karne ke baad
revoke all on function public.create_booking(uuid, text, text, text, text, date, text, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.create_booking(uuid, text, text, text, text, date, text, text, text, text, text)
  to service_role;
