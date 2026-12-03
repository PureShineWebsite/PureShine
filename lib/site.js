// Brand naam aur contact details sirf yahin se change karo.
export const site = {
  brand: "Pure Shines",

  phone: "+966 567 717 869",
  whatsapp: "966567717869", // country code ke saath, bina + aur space ke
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
];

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
    q: "How do I request a cleaner?",
    a: "Fill in the form with your name, phone number, service and staff type. Your request will be sent to our team for follow-up.",
  },
  {
    q: "Can I choose a woman or man cleaner?",
    a: "Yes. Select Woman Cleaner, Man Cleaner or Both in the form.",
  },
  {
    q: "Which services do you offer?",
    a: "Residential cleaning, office cleaning, deep cleaning and cleaning for commercial facilities.",
  },
  {
    q: "Where do you work?",
    a: "We provide cleaning workforce across Saudi Arabia. Mention your city in your request so we can confirm.",
  },
  {
    q: "How much does it cost?",
    a: "The price depends on the service, staff type and schedule. Send us your requirements to get a quote.",
  },
];

export const navLinks = [
  { label: "Home", href: "/", icon: "home" },
  { label: "About Us", href: "/about", icon: "building" },
  { label: "Services", href: "/services", icon: "sparkles", dropdown: true },
  { label: "Our Team", href: "/team", icon: "users" },
  { label: "Contact", href: "/contact", icon: "phone" },
];
