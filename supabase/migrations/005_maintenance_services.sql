-- Services ko do groups mein baantna: cleaning aur maintenance.
-- Purani services "cleaning" ban jati hain. Phir 6 nayi maintenance services judti hain.

alter table public.services
  add column if not exists category text not null default 'cleaning';

alter table public.services
  drop constraint if exists services_category_check;
alter table public.services
  add constraint services_category_check check (category in ('cleaning', 'maintenance'));

insert into public.services (
  slug, title, text, icon, card_image_url, hero_image_url, hero_position,
  intro, includes, ideal_for, sort_order, featured_on_homepage, category
)
values
  (
    'laundry', 'Laundry', 'Washing, ironing and folding done with care.',
    'laundry', '/images/service-laundry.png', '/images/service-laundry.png', 'center 55%',
    'Laundry staff who wash, dry, iron and fold your clothes and linen, so your home always has fresh, ready-to-wear garments.',
    array['Sorting clothes by fabric and colour','Machine washing and drying','Ironing and pressing garments','Folding and arranging in wardrobes','Bed linen and towel washing','Curtain and cushion cover washing'],
    array['Villas','Apartments','Family homes','Staff accommodation'], 4, false, 'maintenance'
  ),
  (
    'electrician', 'Electrician', 'Safe electrical repairs, wiring and fittings.',
    'bolt', '/images/service-electrician.png', '/images/service-electrician.png', 'center 45%',
    'Skilled electricians for repairs, new fittings and fault finding in homes, offices and commercial spaces.',
    array['Fault finding and repairs','Switches, sockets and fittings','Light and fan installation','Distribution board checks','New wiring and cable work','Preventive maintenance visits'],
    array['Villas','Apartments','Offices','Shops and showrooms'], 5, false, 'maintenance'
  ),
  (
    'plumber', 'Plumber', 'Leak repairs, fittings and drainage solutions.',
    'wrench', '/images/service-plumber.png', '/images/service-plumber.png', 'center 60%',
    'Experienced plumbers for leaks, blockages and new fittings in kitchens, bathrooms and across your property.',
    array['Leak detection and repair','Tap, mixer and shower fitting','Drain and pipe unblocking','Toilet and flush repairs','Water heater installation','Kitchen sink and pipe work'],
    array['Villas','Apartments','Offices','Restaurants'], 6, false, 'maintenance'
  ),
  (
    'carpenter', 'Carpenter', 'Furniture repairs, fittings and woodwork.',
    'hammer', '/images/service-carpenter.png', '/images/service-carpenter.png', 'center 50%',
    'Skilled carpenters for furniture assembly, repairs and custom woodwork in homes and offices.',
    array['Furniture assembly and installation','Door, hinge and lock repairs','Wardrobe and cabinet fitting','Shelves and wall mounting','Wooden furniture repairs','Custom woodwork on request'],
    array['Villas','Apartments','Offices','Showrooms'], 7, false, 'maintenance'
  ),
  (
    'painter', 'Painter', 'Clean, even painting for walls and ceilings.',
    'roller', '/images/service-painter.png', '/images/service-painter.png', 'center 45%',
    'Professional painters for interior and exterior walls, ceilings and touch-ups, with a neat finish and a clean site.',
    array['Interior wall and ceiling painting','Exterior wall painting','Surface preparation and putty','Crack and patch repairs','Door and wood polish','Covering and clean-up after work'],
    array['Villas','Apartments','Offices','Commercial buildings'], 8, false, 'maintenance'
  ),
  (
    'ac-technician', 'AC Technician', 'AC servicing, repairs and installation.',
    'snowflake', '/images/service-ac-technician.png', '/images/service-ac-technician.png', 'center 35%',
    'AC technicians for servicing, repairs and new installations, keeping your space cool through the Saudi summer.',
    array['Split and window AC servicing','Filter and coil cleaning','Gas refilling and leak checks','AC installation and shifting','Fault diagnosis and repairs','Annual maintenance contracts'],
    array['Villas','Apartments','Offices','Shops and showrooms'], 9, false, 'maintenance'
  )
on conflict (slug) do nothing;
