-- Email verification (signup) aur forgot password, dono 6-digit code se
-- 1. email_codes: ek email + kaam (signup / reset) ka ek hi active code.
--    Code kabhi plain save nahi hota, sirf uska HMAC hash (server ke JWT_SECRET se).
--    Signup ke waqt customer ki details (naam, phone, password hash) payload mein rukti hain;
--    account sirf sahi code ke baad customers table mein banta hai.
-- 2. customers.password_changed_at: password badalne par isse purane saare login (JWT) band ho jaate hain.
-- Ye tables sirf hamara server (service role) padhta/likhta hai; browser ko koi access nahi.

create table if not exists public.email_codes (
  id uuid primary key default gen_random_uuid(),
  purpose text not null check (purpose in ('signup', 'reset')),
  email text not null check (char_length(email) <= 120),
  code_hash text not null,
  payload jsonb not null default '{}'::jsonb,
  attempts integer not null default 0 check (attempts >= 0),
  sends integer not null default 1 check (sends >= 0),
  expires_at timestamptz not null,
  last_sent_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (purpose, email)
);

create index if not exists email_codes_expires_idx on public.email_codes (expires_at);

alter table public.email_codes enable row level security;
revoke all on table public.email_codes from anon, authenticated;
grant select, insert, update, delete on table public.email_codes to service_role;

alter table public.customers
  add column if not exists password_changed_at timestamptz;

grant update (password_hash, password_changed_at) on table public.customers to service_role;
