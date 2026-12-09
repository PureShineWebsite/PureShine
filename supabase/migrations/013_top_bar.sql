-- Website ki patli top bar (location + phone + WhatsApp + Track) admin se on/off.
-- Band karne par booking mein postal code bhi zaroori nahi rehta (area check off).
-- booking_settings pehle se public-read, admin-update aur realtime mein hai.
alter table public.booking_settings
  add column if not exists show_top_bar boolean not null default true;

-- create_booking (012 jaisa), bas postal/area check ab show_top_bar par depend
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

  -- Top bar chalu: sirf admin ke register kiye (aur chalu) areas mein booking.
  -- Top bar band: postal code zaroori nahi (diya ho to sirf format check, area check nahi).
  if coalesce(v_settings.show_top_bar, true) then
    if v_postal !~ '^[0-9]{5}$' then
      raise exception 'POSTAL_CODE_INVALID' using errcode = 'P0001';
    end if;
    if not exists (select 1 from public.service_areas where postal_code = v_postal and active) then
      raise exception 'AREA_NOT_SERVED' using errcode = 'P0001';
    end if;
  elsif v_postal <> '' and v_postal !~ '^[0-9]{5}$' then
    raise exception 'POSTAL_CODE_INVALID' using errcode = 'P0001';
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
