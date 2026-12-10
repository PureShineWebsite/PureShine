-- Services ki suraksha:
-- 1. Service banne ke baad uska slug (URL) nahi badal sakta. Bookings aur workers slug se jude hain,
--    aur purane links (/services/<slug>) bhi toot jaate.
-- 2. Jis service ki chalu bookings (New / Confirmed) hon, woh delete nahi hoti.
--    Completed / Cancelled bookings mein service ka naam (service_required) pehle se save hai, isliye history bachi rehti hai.
-- 3. Service delete ho to workers ki list se uska slug apne aap hat jaata hai.

create or replace function public.guard_service_slug()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.slug is distinct from old.slug then
    raise exception 'SERVICE_SLUG_LOCKED' using errcode = 'P0001',
      hint = 'A service URL slug cannot be changed after the service is created.';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_service_slug on public.services;
create trigger guard_service_slug
  before update of slug on public.services
  for each row execute function public.guard_service_slug();

create or replace function public.guard_service_delete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_active integer;
begin
  select count(*) into v_active
  from public.contact_inquiries
  where service_slug = old.slug
    and status in ('New', 'Confirmed');

  if v_active > 0 then
    raise exception 'SERVICE_HAS_ACTIVE_BOOKINGS' using errcode = 'P0001',
      detail = v_active::text,
      hint = 'Complete or cancel the open bookings for this service before deleting it.';
  end if;
  return old;
end;
$$;

drop trigger if exists guard_service_delete on public.services;
create trigger guard_service_delete
  before delete on public.services
  for each row execute function public.guard_service_delete();

create or replace function public.cleanup_deleted_service()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.workers
  set service_slugs = array_remove(service_slugs, old.slug)
  where old.slug = any (service_slugs);
  return old;
end;
$$;

drop trigger if exists cleanup_deleted_service on public.services;
create trigger cleanup_deleted_service
  after delete on public.services
  for each row execute function public.cleanup_deleted_service();

revoke all on function public.guard_service_slug() from public;
revoke all on function public.guard_service_delete() from public;
revoke all on function public.cleanup_deleted_service() from public;
