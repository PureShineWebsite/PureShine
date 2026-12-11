import { createClient } from "@supabase/supabase-js";
import { cleaners, serviceCategory, services } from "@/lib/site";
import {
  localizeAbout,
  localizeBanner,
  localizeServices,
  localizeStat,
  localizeTeamPage,
  localizeTeamProfile,
} from "@/lib/localize";

const publicUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(publicUrl && publicKey);

function getPublicClient() {
  if (!isSupabaseConfigured) {
    throw new Error("Supabase is not configured. Add its public URL and anon key to .env.local.");
  }

  return createClient(publicUrl, publicKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function throwOnQueryError(result) {
  if (result.error) {
    throw new Error(`Could not load website content: ${result.error.message}`);
  }
  return result.data;
}

const defaultAbout = {
  homepage_title: "Pure Shine",
  homepage_body:
    "A trusted workforce and cleaning services company in the Kingdom of Saudi Arabia, delivering reliable, professional, and well-managed cleaning staff for residential, commercial and business needs.",
  hero_title: "About",
  hero_highlight: "Pure Shine",
  hero_body:
    "A trusted workforce and cleaning services company in the Kingdom of Saudi Arabia.",
  intro_heading: "Cleaning staff you can rely on",
  intro_paragraphs: [
    "Pure Shine delivers reliable, professional and well-managed cleaning staff for residential, commercial and business needs.",
    "Whether you need help at home, in your office or across a large facility, you can request a woman cleaner, a man cleaner or both, with flexible hiring options.",
    "Our approach is simple: you share what you need, we arrange suitable staff, and we support you once the service starts.",
  ],
  hero_image_url: "/images/about-hero-building.png",
  section_image_url: "/images/about-building.png",
};

const defaultTeamPage = {
  title: "Meet Our",
  highlight: "Workforce",
  description:
    "Reliable and trained male and female cleaning staff for homes, offices and businesses.",
  hero_image_url: "/images/team-hero-group.png",
  intro_heading: "A team for every space",
  intro_paragraphs: [
    "Pure Shine provides female and male cleaning staff for homes, offices and businesses across Saudi Arabia. You choose the staff type and tell us what needs to be done.",
    "From everyday upkeep to detailed deep cleaning, we aim to match your request with suitable, professional staff.",
  ],
};

const defaultStats = [
  { id: 1, icon: "building", top_text: "10+", bottom_text: "Years of Service", sort_order: 0 },
  { id: 2, icon: "users", top_text: "Trusted by", bottom_text: "Businesses", sort_order: 1 },
  { id: 3, icon: "pin", top_text: "Across", bottom_text: "Saudi Arabia", sort_order: 2 },
  { id: 4, icon: "star", top_text: "Reliable &", bottom_text: "Professional", sort_order: 3 },
];

// locale: "en" | "ar". Arabic mein har text field admin ka Arabic / built-in Arabic / English (lib/localize.js)
export async function getCmsContent(locale = "en") {
  const content = await loadCmsContent();
  return {
    ...content,
    banner: localizeBanner(content.banner, locale),
    about: localizeAbout(content.about, defaultAbout, locale),
    stats: content.stats.map((stat) => localizeStat(stat, locale)),
    services: localizeServices(content.services, locale),
    teamPage: localizeTeamPage(content.teamPage, defaultTeamPage, locale),
    team: content.team.map((profile) => localizeTeamProfile(profile, locale)),
  };
}

async function loadCmsContent() {
  if (!isSupabaseConfigured) {
    return {
      banner: null,
      about: defaultAbout,
      stats: defaultStats,
      services: services.map((service, sort_order) => ({
        slug: service.slug,
        category: service.category,
        title: service.title,
        text: service.text,
        icon: service.icon,
        image: service.image,
        card_image_url: null,
        hero_image_url: null,
        hero_position: service.heroPosition,
        intro: service.intro,
        includes: service.includes,
        ideal_for: service.idealFor,
        idealFor: service.idealFor,
        heroPosition: service.heroPosition,
        photoPosition: "",
        cardImageUrl: null,
        heroImageUrl: null,
        sort_order,
        featured_on_homepage: service.featured_on_homepage,
      })),
      teamPage: defaultTeamPage,
      team: cleaners.map((cleaner, sort_order) => ({
        key: cleaner.key,
        title: cleaner.title,
        staff_type: cleaner.staffType,
        image_url: null,
        home_image_url: `/images/${cleaner.image}.png`,
        position: cleaner.position,
        text: cleaner.text,
        points: cleaner.points,
        sort_order,
      })),
    };
  }

  const client = getPublicClient();
  const [bannerResult, aboutResult, statsResult, servicesResult, teamPageResult, teamResult] =
    await Promise.all([
      client.from("home_banner").select("*").eq("id", 1).maybeSingle(),
      client.from("about_content").select("*").eq("id", 1).maybeSingle(),
      client.from("site_stats").select("*").order("sort_order"),
      client.from("services").select("*").order("sort_order"),
      client.from("team_page_content").select("*").eq("id", 1).maybeSingle(),
      client.from("team_profiles").select("*").order("sort_order"),
    ]);

  const banner = throwOnQueryError(bannerResult);
  const about = throwOnQueryError(aboutResult);
  const stats = throwOnQueryError(statsResult);
  const serviceRows = throwOnQueryError(servicesResult);
  const teamPage = throwOnQueryError(teamPageResult);
  const team = throwOnQueryError(teamResult);

  return {
    banner,
    about: about ?? defaultAbout,
    stats: stats?.length ? stats : defaultStats,
    services: serviceRows.map((service) => {
      const defaults = services.find((item) => item.slug === service.slug);
      return {
        ...service,
        category: serviceCategory(service),
        image: defaults?.image,
        idealFor: service.ideal_for,
        heroPosition: defaults?.heroPosition || "",
        photoPosition: service.hero_position?.startsWith("object-") ? "" : service.hero_position,
        cardImageUrl: service.card_image_url,
        heroImageUrl: service.hero_image_url,
      };
    }),
    teamPage: teamPage ?? defaultTeamPage,
    team: team?.length
      ? team.map((profile) => ({
          ...profile,
          staffType: profile.staff_type,
          imageUrl: profile.image_url,
          homeImageUrl: profile.home_image_url,
        }))
      : cleaners.map((cleaner, sort_order) => ({
          key: cleaner.key,
          title: cleaner.title,
          staff_type: cleaner.staffType,
          staffType: cleaner.staffType,
          image_url: null,
          home_image_url: `/images/${cleaner.image}.png`,
          position: cleaner.position,
          text: cleaner.text,
          points: cleaner.points,
          sort_order,
        })),
  };
}
