# Supabase and ImageKit setup

## 1. Configure Supabase

Create a Supabase project and copy its project URL and anon key into `.env.local` using the names in `.env.example`. Never put a service-role key in the browser or commit credentials.

Run the SQL files in order in the Supabase SQL editor:

1. `migrations/001_content_schema.sql`
2. `migrations/002_security_and_realtime.sql`
3. `migrations/003_service_management.sql`
4. `migrations/004_contact_inquiries.sql`
5. `migrations/005_maintenance_services.sql`
6. `migrations/006_bookings.sql`
7. `migrations/007_booking_phase2.sql`
8. `migrations/008_inquiries.sql` (contact page questions; bookings stay in `contact_inquiries`)
9. `migrations/009_customers.sql` (customer accounts; only signed-in customers can book)
10. `migrations/010_pricing.sql` (service packages and prices, VAT, booking amount)
11. `migrations/011_email_verification.sql` (email code for sign up and forgot password)
12. `migrations/012_service_areas.sql` (postal code service areas; bookings only in registered areas)
13. `migrations/013_top_bar.sql` (admin on/off switch for the website top bar; off = no postal code needed to book)
14. `migrations/014_code_attempts.sql` (email code tries counted safely, max 5)
15. `migrations/015_service_guards.sql` (service URL slug locked after creation; services with open bookings cannot be deleted)
16. `migrations/016_remove_track_booking.sql` (removes the old public `track_booking()` lookup; customers see bookings in My Account)
10. `seed.sql`

In Supabase Authentication, enable email/password sign-in and create the intended admin user. Then add that user's immutable auth UUID to the protected admin allowlist from the SQL editor:

```sql
insert into public.admin_users (user_id)
select id
from auth.users
where email = 'admin@example.com'
on conflict (user_id) do nothing;
```

Replace the example email with the address used to create the account. Only project operators with SQL-editor/service-role access can grant admin membership. Other authenticated users can sign in to Supabase, but cannot enter the dashboard, upload images, or write CMS content.

### Customer accounts (JWT)

Customers sign up / sign in on `/signup` and `/login`. This does **not** use Supabase Auth (that is only for admins):

- Passwords are hashed with scrypt and stored in `public.customers` (no browser access; RLS on).
- On sign-in the server sets a signed JWT (HS256, 7 days) in the httpOnly cookie `ps_customer`.
- `proxy.js` sends signed-out visitors from `/book` and `/account` to `/login`; `POST /api/bookings` checks the JWT again and links the booking to the customer (`contact_inquiries.customer_id`).
- `create_booking()` can only be called with the service-role key, so nobody can book around the login with the public anon key.

Add these server-only values to `.env.local` (never with a `NEXT_PUBLIC_` prefix):

- `SUPABASE_SERVICE_ROLE_KEY`: Supabase → Project Settings → API keys.
- `JWT_SECRET`: 32+ random characters, e.g. `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`. Changing it signs every customer out.

Login attempts are limited in memory (10 failures per IP + email per 15 minutes). If you run several server instances, move this to a shared store such as Redis.

## 2. Configure ImageKit

Create an ImageKit account and add the public key, URL endpoint, and private key to `.env.local`. The private key is read only by `/api/imagekit-auth`; never use a `NEXT_PUBLIC_` prefix for it.

## 3. Run locally

Restart Next.js after editing `.env.local`, then open `/admin`. The dashboard uses Supabase Auth email/password, checks the `admin_users` allowlist, and writes through RLS. Image uploads are signed only after the server verifies both the session and admin membership.

Content reads are public. The Realtime publication updates open pages after a change; page data is also fetched without a persistent Next.js cache.

Existing services are marked as featured by the service-management migration. New services default to not featured and can be included on the homepage from the Services section in `/admin`.

The booking form (homepage and Contact page) creates bookings through the `create_booking()` database function, which checks working days, closed dates, slot capacity and past time slots in Saudi time. Bookings are stored in `contact_inquiries`. The Bookings section in `/admin` shows them by Today, Upcoming, Week and All, is restricted to authorized admins, and receives new bookings through Supabase Realtime. Working days, closed dates and slot limits are edited under Bookings → Booking settings.

Phase 2 adds a `workers` table (admin only), worker assignment on bookings with a database check that one worker is never booked at overlapping times, admin-created and rescheduled bookings through `admin_create_booking()` and `admin_reschedule_booking()`. Customers see their bookings and status on `/account` (the old public `/track` page and `track_booking()` were removed in migration 016; `/track` now redirects to `/account`).
