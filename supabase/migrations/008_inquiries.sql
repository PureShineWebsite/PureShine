-- Contact page ke sawal (inquiries): bookings se alag table.
-- Bookings ab bhi contact_inquiries table mein hain (006 dekho); ye nayi table sirf sawalon ke liye hai.
-- Website seedha insert nahi karti, sirf create_inquiry() se (spam limit ke saath).

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  full_name text not null
    check (char_length(btrim(full_name)) between 1 and 80),
  phone_number text not null,
  email text not null default '',
  topic text not null default 'General question'
    check (char_length(btrim(topic)) between 1 and 60),
  message text not null
    check (char_length(btrim(message)) between 10 and 1000),
  status text not null default 'New'
    check (status in ('New', 'Replied', 'Closed')),
  created_at timestamptz not null default now()
);

-- Phone / email ke rules alag se: file dobara chalane par purani table par bhi naye rules lag jaate hain.
-- not valid = purani rows ko nahi jaanchta (migration atakti nahi), har nayi / badli row par rule lagta hai.
alter table public.inquiries
  drop constraint if exists inquiries_phone_number_check,
  drop constraint if exists inquiries_email_check;
alter table public.inquiries
  add constraint inquiries_phone_number_check
    check (phone_number ~ '^\+?[0-9 -]{7,20}$') not valid,
  add constraint inquiries_email_check
    check (email = '' or (char_length(email) <= 120 and email ~* '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$')) not valid;

create index if not exists inquiries_created_at_idx on public.inquiries (created_at desc);
create index if not exists inquiries_status_idx on public.inquiries (status);

alter table public.inquiries enable row level security;
revoke all on table public.inquiries from anon, authenticated;
grant select, update, delete on table public.inquiries to authenticated;

drop policy if exists "Admins can read inquiries" on public.inquiries;
create policy "Admins can read inquiries"
  on public.inquiries for select to authenticated
  using (public.is_admin());

drop policy if exists "Admins can update inquiries" on public.inquiries;
create policy "Admins can update inquiries"
  on public.inquiries for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete inquiries" on public.inquiries;
create policy "Admins can delete inquiries"
  on public.inquiries for delete to authenticated
  using (public.is_admin());

-- Sawal bhejna: check karke save karta hai. Ek phone number se din mein 5 se zyada nahi.
create or replace function public.create_inquiry(
  p_full_name text,
  p_phone_number text,
  p_email text default '',
  p_topic text default '',
  p_message text default ''
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_phone_digits text := regexp_replace(coalesce(p_phone_number, ''), '\D', '', 'g');
  v_phone text := btrim(coalesce(p_phone_number, ''));
  v_email text := lower(btrim(coalesce(p_email, '')));
begin
  if char_length(btrim(coalesce(p_full_name, ''))) < 1 then
    raise exception 'NAME_REQUIRED' using errcode = 'P0001';
  end if;
  -- Website form jaisa hi rule: +, ank, space, dash; 7-20 characters
  if v_phone !~ '^\+?[0-9 -]{7,20}$' or char_length(v_phone_digits) < 7 then
    raise exception 'PHONE_INVALID' using errcode = 'P0001';
  end if;
  if v_email <> '' and (char_length(v_email) > 120 or v_email !~* '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$') then
    raise exception 'EMAIL_INVALID' using errcode = 'P0001';
  end if;
  if char_length(btrim(coalesce(p_message, ''))) < 10 then
    raise exception 'MESSAGE_TOO_SHORT' using errcode = 'P0001';
  end if;

  if (select count(*) from public.inquiries
      where regexp_replace(phone_number, '\D', '', 'g') = v_phone_digits
        and created_at > now() - interval '1 day') >= 5 then
    raise exception 'TOO_MANY_INQUIRIES' using errcode = 'P0001';
  end if;

  insert into public.inquiries (full_name, phone_number, email, topic, message)
  values (
    left(btrim(p_full_name), 80),
    v_phone,
    v_email,
    left(coalesce(nullif(btrim(p_topic), ''), 'General question'), 60),
    left(btrim(p_message), 1000)
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.create_inquiry(text, text, text, text, text) from public;
grant execute on function public.create_inquiry(text, text, text, text, text) to anon, authenticated;

-- Admin panel mein live updates
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'inquiries'
  ) then
    alter publication supabase_realtime add table public.inquiries;
  end if;
end;
$$;
