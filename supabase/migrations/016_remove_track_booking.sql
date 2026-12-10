-- Public /track page hata diya: customer apni bookings "My Account" (login) mein dekhta hai.
-- Booking number + phone se public lookup wala function ab kisi kaam ka nahi, isliye hata do.
drop function if exists public.track_booking(text, text);
