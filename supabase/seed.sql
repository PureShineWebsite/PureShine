insert into public.home_banner (id, headline, description, slides)
values (
  1,
  E'Professional\nCleaning Workforce in\nSaudi Arabia',
  'Reliable and trained male and female cleaning staff for homes, offices, and businesses across the Kingdom.',
  '[
    {"image_url":"/images/hero-banner.png","alt":"Female and male cleaners in uniform with the Riyadh skyline","position":"88% center"},
    {"image_url":"/images/hero-banner-2.png","alt":"Female and male cleaners with cleaning supplies in a living room overlooking Riyadh","position":"92% center"},
    {"image_url":"/images/hero-banner-3.png","alt":"Female and male cleaners with a cleaning trolley in a glass lobby overlooking Riyadh","position":"96% center"}
  ]'::jsonb
)
on conflict (id) do nothing;

insert into public.about_content (
  id, homepage_title, homepage_body, hero_title, hero_highlight, hero_body,
  intro_heading, intro_paragraphs, hero_image_url, section_image_url
)
values (
  1,
  'Pure Shine',
  'A trusted workforce and cleaning services company in the Kingdom of Saudi Arabia, delivering reliable, professional, and well-managed cleaning staff for residential, commercial and business needs.',
  'About',
  'Pure Shine',
  'A trusted workforce and cleaning services company in the Kingdom of Saudi Arabia.',
  'Cleaning staff you can rely on',
  '[
    "Pure Shine delivers reliable, professional and well-managed cleaning staff for residential, commercial and business needs.",
    "Whether you need help at home, in your office or across a large facility, you can request a woman cleaner, a man cleaner or both, with flexible hiring options.",
    "Our approach is simple: you share what you need, we arrange suitable staff, and we support you once the service starts."
  ]'::jsonb,
  '/images/about-hero-building.png',
  '/images/about-building.png'
)
on conflict (id) do nothing;

insert into public.site_stats (id, icon, top_text, bottom_text, sort_order)
values
  (1, 'building', '10+', 'Years of Service', 0),
  (2, 'users', 'Trusted by', 'Businesses', 1),
  (3, 'pin', 'Across', 'Saudi Arabia', 2),
  (4, 'star', 'Reliable &', 'Professional', 3)
on conflict (id) do nothing;

insert into public.services (
  slug, title, text, icon, card_image_url, hero_image_url, hero_position,
  intro, includes, ideal_for, sort_order, featured_on_homepage, category
)
values
  (
    'residential-cleaning', 'Residential Cleaning', 'Keep your home clean, fresh and comfortable.',
    'home', '/images/service-residential.png', '/images/service-residential.png', 'center 65%',
    'Cleaning staff for villas, apartments and family homes. Tell us how often you need help and whether you prefer a woman or man cleaner.',
    array['Dusting and wiping furniture and surfaces','Sweeping, mopping and vacuuming floors','Kitchen counters, sink and appliance exteriors','Bathroom cleaning and sanitising','Tidying bedrooms and living areas','Trash collection and disposal'],
    array['Villas','Apartments','Family homes','Staff accommodation'], 0, true, 'cleaning'
  ),
  (
    'office-cleaning', 'Office Cleaning', 'A clean and productive workspace for your team.',
    'building', '/images/service-office.png', '/images/service-office.png', 'center 60%',
    'Keep workstations, meeting rooms and shared areas clean so your team can focus on their work.',
    array['Desks, workstations and meeting rooms','Reception and common areas','Pantry and break room cleaning','Washroom cleaning and restocking','Floor and carpet care','Emptying waste bins'],
    array['Corporate offices','Small businesses','Showrooms','Co-working spaces'], 1, true, 'cleaning'
  ),
  (
    'deep-cleaning', 'Deep Cleaning', 'Thorough and detailed cleaning for a healthier environment.',
    'sparkles', '/images/service-deep.png', '/images/service-deep.png', 'center 70%',
    'A detailed, top-to-bottom clean for places that need more than regular upkeep, including hard floors and hard-to-reach areas.',
    array['Machine scrubbing of hard floors','Detailed kitchen degreasing','Bathroom descaling and sanitising','Windows, frames and glass','Corners, skirting and hard-to-reach areas','Move-in and move-out detailing'],
    array['Move-in or move-out','After renovation','Seasonal cleaning','Before events'], 2, true, 'cleaning'
  ),
  (
    'commercial-facilities', 'Commercial Facilities', 'Reliable cleaning staff for malls, buildings and large spaces.',
    'building', '/images/service-commercial.png', '/images/service-commercial.png', 'center 55%',
    'Cleaning workforce for large, busy spaces where entrances, corridors and shared areas need regular attention.',
    array['Lobbies, corridors and entrances','Large-area floor cleaning and polishing','Glass partitions and doors','Washroom upkeep','Waste handling support','Daily upkeep of high-traffic zones'],
    array['Malls','Commercial buildings','Showrooms','Large facilities'], 3, true, 'cleaning'
  ),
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

insert into public.team_page_content (
  id, title, highlight, description, hero_image_url, intro_heading, intro_paragraphs
)
values (
  1,
  'Meet Our',
  'Workforce',
  'Reliable and trained male and female cleaning staff for homes, offices and businesses.',
  '/images/team-hero-group.png',
  'A team for every space',
  '[
    "Pure Shine provides female and male cleaning staff for homes, offices and businesses across Saudi Arabia. You choose the staff type and tell us what needs to be done.",
    "From everyday upkeep to detailed deep cleaning, we aim to match your request with suitable, professional staff."
  ]'::jsonb
)
on conflict (id) do nothing;

insert into public.team_profiles (
  key, title, staff_type, image_url, home_image_url, position, text, points, sort_order
)
values
  (
    'woman', 'Woman', 'Woman Cleaner', '/images/team-woman.png', '/images/woman-cleaner.png', 'object-[45%_35%]',
    'Professional and trusted female cleaners for homes, offices and commercial spaces.',
    array['Homes and family spaces','Offices and commercial spaces','Uniformed, professional appearance','Flexible hiring options'], 0
  ),
  (
    'man', 'Man', 'Man Cleaner', '/images/man-cleaner.png', '/images/man-cleaner.png', 'object-[60%_25%]',
    'Skilled and dependable male cleaners for offices, buildings and businesses.',
    array['Offices and business premises','Buildings and commercial facilities','Glass and floor care','Flexible hiring options'], 1
  )
on conflict (key) do nothing;
