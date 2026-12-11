// Brand naam aur contact details sirf yahin se change karo.
export const site = {
  brand: "Pure Shine",

  phone: "+966 59 496 7099",
  whatsapp: "966594967099", // country code ke saath, bina + aur space ke
  email: "contact@pureshines.com",
  website: "pureshines.com",
  address: ["Al Jabal St. - Al Merqob Dist.", "Al Jubail - 35514 - KSA"],
  cr: "2055141420",
  vat: "312058907400003",
  year: 2026,
};

// Har service ka apna page: /services/<slug>
export const services = [
  {
    slug: "residential-cleaning",
    category: "cleaning",
    title: "Residential Cleaning",
    text: "Keep your home clean, fresh and comfortable.",
    icon: "home",
    featured_on_homepage: true,
    image: "service-residential",
    heroPosition: "object-[center_65%]", // chaude banner mein photo ka kaunsa hissa dikhe
    intro:
      "Cleaning staff for villas, apartments and family homes. Tell us how often you need help and whether you prefer a woman or man cleaner.",
    includes: [
      "Dusting and wiping furniture and surfaces",
      "Sweeping, mopping and vacuuming floors",
      "Kitchen counters, sink and appliance exteriors",
      "Bathroom cleaning and sanitising",
      "Tidying bedrooms and living areas",
      "Trash collection and disposal",
    ],
    idealFor: ["Villas", "Apartments", "Family homes", "Staff accommodation"],
  },
  {
    slug: "office-cleaning",
    category: "cleaning",
    title: "Office Cleaning",
    text: "A clean and productive workspace for your team.",
    icon: "building",
    featured_on_homepage: true,
    image: "service-office",
    heroPosition: "object-[center_60%]",
    intro:
      "Keep workstations, meeting rooms and shared areas clean so your team can focus on their work.",
    includes: [
      "Desks, workstations and meeting rooms",
      "Reception and common areas",
      "Pantry and break room cleaning",
      "Washroom cleaning and restocking",
      "Floor and carpet care",
      "Emptying waste bins",
    ],
    idealFor: ["Corporate offices", "Small businesses", "Showrooms", "Co-working spaces"],
  },
  {
    slug: "deep-cleaning",
    category: "cleaning",
    title: "Deep Cleaning",
    text: "Thorough and detailed cleaning for a healthier environment.",
    icon: "sparkles",
    featured_on_homepage: true,
    image: "service-deep",
    heroPosition: "object-[center_70%]",
    intro:
      "A detailed, top-to-bottom clean for places that need more than regular upkeep, including hard floors and hard-to-reach areas.",
    includes: [
      "Machine scrubbing of hard floors",
      "Detailed kitchen degreasing",
      "Bathroom descaling and sanitising",
      "Windows, frames and glass",
      "Corners, skirting and hard-to-reach areas",
      "Move-in and move-out detailing",
    ],
    idealFor: ["Move-in or move-out", "After renovation", "Seasonal cleaning", "Before events"],
  },
  {
    slug: "commercial-facilities",
    category: "cleaning",
    title: "Commercial Facilities",
    text: "Reliable cleaning staff for malls, buildings and large spaces.",
    icon: "building",
    featured_on_homepage: true,
    image: "service-commercial",
    heroPosition: "object-[center_55%]",
    intro:
      "Cleaning workforce for large, busy spaces where entrances, corridors and shared areas need regular attention.",
    includes: [
      "Lobbies, corridors and entrances",
      "Large-area floor cleaning and polishing",
      "Glass partitions and doors",
      "Washroom upkeep",
      "Waste handling support",
      "Daily upkeep of high-traffic zones",
    ],
    idealFor: ["Malls", "Commercial buildings", "Showrooms", "Large facilities"],
  },
  {
    slug: "laundry",
    category: "maintenance",
    title: "Laundry",
    text: "Washing, ironing and folding done with care.",
    icon: "laundry",
    featured_on_homepage: false,
    image: "service-laundry",
    heroPosition: "object-[center_55%]",
    intro:
      "Laundry staff who wash, dry, iron and fold your clothes and linen, so your home always has fresh, ready-to-wear garments.",
    includes: [
      "Sorting clothes by fabric and colour",
      "Machine washing and drying",
      "Ironing and pressing garments",
      "Folding and arranging in wardrobes",
      "Bed linen and towel washing",
      "Curtain and cushion cover washing",
    ],
    idealFor: ["Villas", "Apartments", "Family homes", "Staff accommodation"],
  },
  {
    slug: "electrician",
    category: "maintenance",
    title: "Electrician",
    text: "Safe electrical repairs, wiring and fittings.",
    icon: "bolt",
    featured_on_homepage: false,
    image: "service-electrician",
    heroPosition: "object-[center_45%]",
    intro:
      "Skilled electricians for repairs, new fittings and fault finding in homes, offices and commercial spaces.",
    includes: [
      "Fault finding and repairs",
      "Switches, sockets and fittings",
      "Light and fan installation",
      "Distribution board checks",
      "New wiring and cable work",
      "Preventive maintenance visits",
    ],
    idealFor: ["Villas", "Apartments", "Offices", "Shops and showrooms"],
  },
  {
    slug: "plumber",
    category: "maintenance",
    title: "Plumber",
    text: "Leak repairs, fittings and drainage solutions.",
    icon: "wrench",
    featured_on_homepage: false,
    image: "service-plumber",
    heroPosition: "object-[center_60%]",
    intro:
      "Experienced plumbers for leaks, blockages and new fittings in kitchens, bathrooms and across your property.",
    includes: [
      "Leak detection and repair",
      "Tap, mixer and shower fitting",
      "Drain and pipe unblocking",
      "Toilet and flush repairs",
      "Water heater installation",
      "Kitchen sink and pipe work",
    ],
    idealFor: ["Villas", "Apartments", "Offices", "Restaurants"],
  },
  {
    slug: "carpenter",
    category: "maintenance",
    title: "Carpenter",
    text: "Furniture repairs, fittings and woodwork.",
    icon: "hammer",
    featured_on_homepage: false,
    image: "service-carpenter",
    heroPosition: "object-[center_50%]",
    intro:
      "Skilled carpenters for furniture assembly, repairs and custom woodwork in homes and offices.",
    includes: [
      "Furniture assembly and installation",
      "Door, hinge and lock repairs",
      "Wardrobe and cabinet fitting",
      "Shelves and wall mounting",
      "Wooden furniture repairs",
      "Custom woodwork on request",
    ],
    idealFor: ["Villas", "Apartments", "Offices", "Showrooms"],
  },
  {
    slug: "painter",
    category: "maintenance",
    title: "Painter",
    text: "Clean, even painting for walls and ceilings.",
    icon: "roller",
    featured_on_homepage: false,
    image: "service-painter",
    heroPosition: "object-[center_45%]",
    intro:
      "Professional painters for interior and exterior walls, ceilings and touch-ups, with a neat finish and a clean site.",
    includes: [
      "Interior wall and ceiling painting",
      "Exterior wall painting",
      "Surface preparation and putty",
      "Crack and patch repairs",
      "Door and wood polish",
      "Covering and clean-up after work",
    ],
    idealFor: ["Villas", "Apartments", "Offices", "Commercial buildings"],
  },
  {
    slug: "ac-technician",
    category: "maintenance",
    title: "AC Technician",
    text: "AC servicing, repairs and installation.",
    icon: "snowflake",
    featured_on_homepage: false,
    image: "service-ac-technician",
    heroPosition: "object-[center_35%]",
    intro:
      "AC technicians for servicing, repairs and new installations, keeping your space cool through the Saudi summer.",
    includes: [
      "Split and window AC servicing",
      "Filter and coil cleaning",
      "Gas refilling and leak checks",
      "AC installation and shifting",
      "Fault diagnosis and repairs",
      "Annual maintenance contracts",
    ],
    idealFor: ["Villas", "Apartments", "Offices", "Shops and showrooms"],
  },
];

// Services do groups mein dikhti hain. Admin panel mein har service ki category set hoti hai.
export const serviceGroups = [
  { key: "cleaning", label: "Cleaning Services", short: "Cleaning" },
  { key: "maintenance", label: "Maintenance & Home Services", short: "Maintenance" },
];

// Database mein category na ho (purani rows) to lib wali default, warna "cleaning"
export function serviceCategory(service) {
  if (service?.category) return service.category;
  return services.find((item) => item.slug === service?.slug)?.category ?? "cleaning";
}

export const isMaintenance = (service) => serviceCategory(service) === "maintenance";

// Maintenance services mein staff type nahi poocha jata, yeh save hota hai
export const technicianStaff = "Technician";

export const cleaners = [
  {
    key: "woman",
    title: "Woman",
    staffType: "Woman Cleaner",
    image: "woman-cleaner",
    position: "md:object-[66%_center]", // side-by-side card mein chehra crop na ho
    text: "Professional and trusted female cleaners for homes, offices and commercial spaces.",
    points: [
      "Homes and family spaces",
      "Offices and commercial spaces",
      "Uniformed, professional appearance",
      "Flexible hiring options",
    ],
  },
  {
    key: "man",
    title: "Man",
    staffType: "Man Cleaner",
    image: "man-cleaner",
    position: "md:object-[52%_center]",
    text: "Skilled and dependable male cleaners for offices, buildings and businesses.",
    points: [
      "Offices and business premises",
      "Buildings and commercial facilities",
      "Glass and floor care",
      "Flexible hiring options",
    ],
  },
];

export const hiringPlans = [
  {
    title: "One-Time Cleaning",
    icon: "sparkles",
    text: "For a single visit when a place needs extra attention.",
    points: ["Deep cleaning", "Before or after events", "Move-in or move-out"],
  },
  {
    title: "Daily Support",
    icon: "clock",
    text: "For places that need cleaning staff day after day.",
    points: ["Homes and family spaces", "Offices and shared areas", "Busy commercial spaces"],
  },
  {
    title: "Monthly Staff",
    icon: "calendar",
    text: "For an ongoing staff requirement over a longer period.",
    points: ["Villas and large homes", "Offices and buildings", "Large facilities"],
  },
];

export const staffTypes = ["Woman Cleaner", "Man Cleaner", "Both"];

export const faqs = [
  {
    q: "How do I book a cleaner?",
    a: "Open the Book a Service page, choose the service, staff type, date and time slot, and add your address. You will get a booking number, and our team will confirm your booking on WhatsApp or by phone.",
  },
  {
    q: "Can I choose a woman or man cleaner?",
    a: "Yes. For cleaning services, select Woman Cleaner, Man Cleaner or Both in the booking form. For maintenance services we send a skilled technician.",
  },
  {
    q: "Which services do you offer?",
    a: "Cleaning: residential, office, deep and commercial facilities cleaning. Maintenance and home services: laundry, electrician, plumber, carpenter, painter and AC technician.",
  },
  {
    q: "Where do you work?",
    a: "We provide cleaning workforce across Saudi Arabia. Send us a message with your city and we will confirm.",
  },
  {
    q: "How much does it cost?",
    a: "Each service page shows its packages and prices, and the booking form shows the total before you book. All prices include VAT. Some services are priced on quote: our team confirms the price with you before the visit.",
  },
];

// Contact page ke inquiry form ke vishay
export const inquiryTopics = [
  "General question",
  "Pricing / quote",
  "Service availability in my city",
  "Monthly or long-term staff",
  "Business / partnership",
  "Feedback or complaint",
  "Other",
];

// key: messages/*.json ke "nav" mein label
export const navLinks = [
  { key: "home", label: "Home", href: "/", icon: "home" },
  { key: "about", label: "About Us", href: "/about", icon: "building" },
  { key: "services", label: "Services", href: "/services", icon: "sparkles", dropdown: true },
  { key: "team", label: "Our Team", href: "/team", icon: "users" },
  { key: "contact", label: "Contact", href: "/contact", icon: "phone" },
];
