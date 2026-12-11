"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import logo from "@/public/images/logo.png";
import AdminAreas from "@/components/admin/AdminAreas";
import AdminBookings from "@/components/admin/AdminBookings";
import AdminCustomers from "@/components/admin/AdminCustomers";
import AdminHome from "@/components/admin/AdminHome";
import AdminImageField from "@/components/admin/AdminImageField";
import AdminInquiries from "@/components/admin/AdminInquiries";
import AdminPrices from "@/components/admin/AdminPrices";
import AdminWorkers from "@/components/admin/AdminWorkers";
import useNewBookingCount from "@/components/admin/useNewBookingCount";
import { AdminField, AdminLinesField } from "@/components/admin/AdminField";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { serviceCategory, serviceGroups } from "@/lib/site";
import { cleanPriceOptions, priceOptionsError } from "@/lib/pricing";
import { aboutAr, servicesAr, statsAr, teamPageAr, teamProfilesAr } from "@/lib/content-ar";

// Arabic version of a CMS row's text lives in its "ar" object (migration 018).
// Empty Arabic field = the website shows the built-in Arabic text (if the English is unchanged) or the English.
const withAr = (row, field, value) => ({ ar: { ...(row?.ar ?? {}), [field]: value } });

function ArabicSection({ children }) {
  return (
    <div className="admin-arabic">
      <h3>Arabic (العربية)</h3>
      <p>Shown on the Arabic site (/ar). Leave a field empty to use the built-in Arabic text, or the English text if you changed it.</p>
      {children}
    </div>
  );
}

const navigationGroups = [
  {
    label: "Overview",
    items: [{ id: "Dashboard", label: "Dashboard", icon: "dashboard" }],
  },
  {
    label: "Website content",
    items: [
      { id: "Home banner", label: "Home Banner", icon: "home" },
      { id: "About and stats", label: "About & Stats", icon: "about" },
      { id: "Services", label: "Services", icon: "services" },
      { id: "Prices", label: "Prices", icon: "tag" },
      { id: "Service areas", label: "Service Areas", icon: "pin" },
      { id: "Our team", label: "Our Team", icon: "team" },
    ],
  },
  {
    label: "Customer requests",
    items: [
      { id: "Workers", label: "Workers", icon: "team" },
      { id: "Bookings", label: "Bookings", icon: "calendar" },
      { id: "Inquiries", label: "Inquiries", icon: "inquiries" },
      { id: "Customers", label: "Customers", icon: "customers" },
    ],
  },
  {
    label: "Assets",
    items: [{ id: "Media library", label: "Media Library", icon: "media" }],
  },
];
// In sections ka apna save hota hai, neeche wala "Save changes" bar nahi dikhta
const toolSections = ["Dashboard", "Media library", "Prices", "Service areas", "Bookings", "Inquiries", "Customers", "Workers"];
const sectionTitles = Object.fromEntries(
  navigationGroups.flatMap((group) => group.items.map((item) => [item.id, item.label]))
);
// Home banner: kitni slides ho sakti hain (har slide badi photo hai, zyada se site slow)
const MAX_BANNER_SLIDES = 5;
// Phone par photo ka kaunsa hissa dikhe (desktop par poori photo center mein hi dikhti hai)
const bannerPositions = [
  { value: "15% center", label: "Left" },
  { value: "center", label: "Center" },
  { value: "88% center", label: "Right" },
];
// _key sirf admin list ke liye hai (order badalne par cards mix na hon); save karte waqt hata dete hain
let slideKeyCounter = 0;
const withSlideKey = (slide) => ({ ...slide, _key: `slide-${++slideKeyCounter}` });
const stripSlideKeys = (banner) => ({
  ...banner,
  slides: banner.slides.map(({ _key, ...slide }) => slide),
});
function bannerSlidesError(slides) {
  if (!slides.length) return "Add at least one banner image.";
  if (slides.length > MAX_BANNER_SLIDES) return `You can have at most ${MAX_BANNER_SLIDES} banner images.`;
  const missingImage = slides.findIndex((slide) => !slide.image_url?.trim());
  if (missingImage !== -1) return `Banner ${missingImage + 1} needs an image. Upload one or remove that banner.`;
  const missingAlt = slides.findIndex((slide) => !slide.alt?.trim());
  if (missingAlt !== -1) return `Banner ${missingAlt + 1} needs an image description.`;
  return "";
}

// Section URL hash mein rehta hai (#bookings) taaki refresh / back par wahi page khule
const sectionToHash = (id) => id.toLowerCase().replace(/\s+/g, "-");
const hashToSection = Object.fromEntries(Object.keys(sectionTitles).map((id) => [sectionToHash(id), id]));
function sectionFromLocation() {
  if (typeof window === "undefined") return "Dashboard";
  return hashToSection[decodeURIComponent(window.location.hash.slice(1))] || "Dashboard";
}
const serviceIcons = [
  "home",
  "building",
  "sparkles",
  "briefcase",
  "broom",
  "mop",
  "pot",
  "shower",
  "bed",
  "window",
  "trash",
  "users",
  "clock",
  "diamond",
  "gear",
  "leaf",
  "shield",
  "target",
  "award",
  "calendar",
  "check",
  "laundry",
  "bolt",
  "wrench",
  "hammer",
  "roller",
  "snowflake",
];
const iconPaths = {
  customers: ["M19 21v-1.5a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4V21M12 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"],
  home: ["M3 10.5 12 3l9 7.5M5.5 9.5V21h13V9.5M9.5 21v-7h5v7"],
  about: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 11v5M12 7h.01"],
  services: ["M4 7.5h16v13H4zM8 7.5V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2.5M4 12h16M10 12v2h4v-2"],
  tag: ["M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9-9-9ZM7.5 7.5h.01"],
  pin: ["M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z", "M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"],
  team: ["M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM16 4.2a3.5 3.5 0 0 1 0 6.6M17 15h.5a3.5 3.5 0 0 1 3.5 3.5V20"],
  inquiries: ["M7 8h10M7 12h6M5 3h14a2 2 0 0 1 2 2v14l-4-3H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"],
  dashboard: ["M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z"],
  calendar: ["M4 6h16v15H4zM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2"],
  media: ["M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9h.01"],
  chevron: ["m9 18 6-6-6-6"],
  menu: ["M4 6h16M4 12h16M4 18h16"],
  logout: ["M10 17l5-5-5-5M15 12H3M21 19V5a2 2 0 0 0-2-2h-5M19 21h-5"],
  external: ["M14 3h7v7M10 14 21 3M21 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h6"],
  shield: ["M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"],
  eye: ["M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"],
  eyeOff: ["m3 3 18 18M10.6 6.2A10.7 10.7 0 0 1 12 6c6.5 0 10 6 10 6a16 16 0 0 1-3.1 3.8M6.2 6.2C3.5 8 2 12 2 12s3.5 6 10 6c1 0 2-.2 2.8-.5"],
};
const configured =
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

function queryError(result, label) {
  if (result.error) throw new Error(`${label}: ${result.error.message}`);
  return result.data;
}


function createServiceDraft(services) {
  let suffix = services.length + 1;
  let slug = "new-service";
  while (services.some((service) => service.slug === slug)) {
    slug = `new-service-${suffix}`;
    suffix += 1;
  }
  const sort_order = Math.max(-1, ...services.map((service) => Number(service.sort_order) || 0)) + 1;

  return {
    slug,
    title: "",
    text: "",
    icon: "sparkles",
    category: "cleaning",
    slot_capacity: null,
    card_image_url: "",
    hero_image_url: "",
    hero_position: "center",
    intro: "",
    includes: [],
    ideal_for: [],
    sort_order,
    featured_on_homepage: false,
    price_options: [],
    _originalSlug: null,
  };
}

function validateService(service) {
  if (!service.title.trim()) return "Add a service title.";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(service.slug)) {
    return "Use a URL slug with lowercase letters, numbers, and single hyphens.";
  }
  if (!service.text.trim()) return "Add a card description.";
  if (!service.icon.trim()) return "Add an icon name.";
  if (!service.intro.trim()) return "Add a service page introduction.";
  if (!service.includes.length) return "Add at least one included task.";
  if (!service.ideal_for.length) return "Add at least one suitable place.";
  if (!service.card_image_url) return "Upload a homepage service card image.";
  if (!service.hero_image_url) return "Upload a service page image.";
  const priceError = priceOptionsError(service.price_options ?? []);
  if (priceError) return `Packages and prices: ${priceError}`;
  return "";
}

function LoadingPanel({ children }) {
  return <div className="admin-message" role="status">{children}</div>;
}

function AdminIcon({ name }) {
  return (
    <svg
      aria-hidden="true"
      className="admin-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
    >
      {iconPaths[name].map((path) => <path d={path} key={path} />)}
    </svg>
  );
}

function AdminLoginIdentity() {
  return (
    <div className="admin-login-brand">
      <span className="admin-login-mark"><AdminIcon name="shield" /></span>
      <Image src={logo} alt="Pure Shine" className="admin-login-logo" priority />
    </div>
  );
}

export default function AdminDashboard() {
  const pathname = usePathname();
  const router = useRouter();
  const [supabase, setSupabase] = useState(null);
  const [authState, setAuthState] = useState(configured ? "checking" : "missing-config");
  const newBookings = useNewBookingCount(supabase, authState === "ready");
  const newInquiries = useNewBookingCount(supabase, authState === "ready", "inquiries");
  const [user, setUser] = useState(null);
  const [content, setContent] = useState(null);
  const [section, setSection] = useState("Dashboard");
  // Dashboard se aaye to section kis view / filter mein khule (key badalne par component naya banta hai)
  const [intent, setIntent] = useState({ key: 0 });
  const [serviceSlug, setServiceSlug] = useState("");
  const [teamKey, setTeamKey] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  // Jis user ka admin check ho chuka (ya chal raha) hai, uski id; same user ke liye dobara verify nahi
  const verifiedUserId = useRef(null);

  const loadContent = useCallback(async (client) => {
    const [bannerResult, aboutResult, statsResult, servicesResult, teamPageResult, teamResult] =
      await Promise.all([
        client.from("home_banner").select("*").eq("id", 1).single(),
        client.from("about_content").select("*").eq("id", 1).single(),
        client.from("site_stats").select("*").order("sort_order"),
        client.from("services").select("*").order("sort_order"),
        client.from("team_page_content").select("*").eq("id", 1).single(),
        client.from("team_profiles").select("*").order("sort_order"),
      ]);

    const nextContent = {
      banner: (({ slides, ...banner }) => ({ ...banner, slides: (slides || []).map(withSlideKey) }))(
        queryError(bannerResult, "Could not load the homepage banner")
      ),
      about: queryError(aboutResult, "Could not load About content"),
      stats: queryError(statsResult, "Could not load About stats"),
      services: queryError(servicesResult, "Could not load services").map((service) => ({
        ...service,
        _originalSlug: service.slug,
      })),
      teamPage: queryError(teamPageResult, "Could not load Our Team content"),
      team: queryError(teamResult, "Could not load team profiles"),
    };

    if (
      !nextContent.stats.length ||
      !nextContent.team.length ||
      !nextContent.banner.slides?.length
    ) {
      throw new Error("CMS seed data is incomplete. Run supabase/seed.sql and refresh this page.");
    }

    setContent(nextContent);
    setServiceSlug((current) => current || nextContent.services[0]?.slug || "");
    setTeamKey((current) => current || nextContent.team[0].key);
  }, []);

  const verifyUser = useCallback(
    async (client, candidate) => {
      verifiedUserId.current = candidate?.id ?? null;
      setError("");
      if (!candidate) {
        setUser(null);
        setContent(null);
        setAuthState("signed-out");
        return;
      }

      setAuthState("checking");
      const { data: membership, error: membershipError } = await client
        .from("admin_users")
        .select("user_id")
        .eq("user_id", candidate.id)
        .maybeSingle();

      if (membershipError) {
        verifiedUserId.current = null;
        setUser(null);
        setAuthState("error");
        setError(`Could not verify admin access: ${membershipError.message}`);
        return;
      }

      if (!membership) {
        setUser(candidate);
        setAuthState("denied");
        setError("This account is not authorized to access the content dashboard.");
        return;
      }

      setUser(candidate);
      setAuthState("loading-content");
      try {
        await loadContent(client);
        setAuthState("ready");
      } catch (loadError) {
        verifiedUserId.current = null;
        setAuthState("error");
        setError(loadError.message);
      }
    },
    [loadContent]
  );

  useEffect(() => {
    if (!configured) return undefined;

    let active = true;
    let client;
    let authTimeout;

    try {
      client = createSupabaseBrowserClient();
      setSupabase(client);
    } catch (clientError) {
      setAuthState("error");
      setError(clientError.message);
      return undefined;
    }

    client.auth
      .getSession()
      .then(async ({ data: sessionData, error: sessionError }) => {
        if (!active) return;
        if (sessionError) {
          setAuthState("error");
          setError(`Could not check the current session: ${sessionError.message}`);
          return;
        }
        if (!sessionData.session) {
          await verifyUser(client, null);
          return;
        }

        const { data, error: authError } = await client.auth.getUser();
        if (!active) return;
        if (authError) {
          setAuthState("error");
          setError(`Could not verify the current session: ${authError.message}`);
          return;
        }
        await verifyUser(client, data.user);
      })
      .catch((sessionError) => {
        if (!active) return;
        setAuthState("error");
        setError(`Could not check the current session: ${sessionError.message}`);
      });

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) => {
      // Supabase har tab focus par SIGNED_IN aur har kuch der mein TOKEN_REFRESHED bhejta hai.
      // Pehla check getSession() wala raasta karta hai; baad mein sirf logout ya naya user aane par hi verify karo.
      if (event === "INITIAL_SESSION") return;
      const nextUserId = session?.user?.id ?? null;
      if (event !== "SIGNED_OUT" && nextUserId && nextUserId === verifiedUserId.current) return;
      if (active) {
        authTimeout = window.setTimeout(
          () => active && void verifyUser(client, session?.user ?? null),
          0
        );
      }
    });

    return () => {
      active = false;
      window.clearTimeout(authTimeout);
      subscription.unsubscribe();
    };
  }, [verifyUser]);


  useEffect(() => {
    if (
      pathname === "/admin" &&
      (authState === "signed-out" || authState === "denied")
    ) {
      router.replace("/admin/login");
    } else if (pathname === "/admin/login" && authState === "ready") {
      router.replace("/admin");
    }
  }, [authState, pathname, router]);

  const selectedService = useMemo(
    () => content?.services.find((service) => service.slug === serviceSlug),
    [content, serviceSlug]
  );
  const selectedTeamMember = useMemo(
    () => content?.team.find((member) => member.key === teamKey),
    [content, teamKey]
  );
  const mediaItems = useMemo(() => {
    if (!content) return [];

    const items = [];
    const add = (label, url, sectionId, details = {}) => {
      if (url) items.push({ label, url, sectionId, ...details });
    };

    content.banner.slides.forEach((slide, index) =>
      add(`Banner image ${index + 1}`, slide.image_url, "Home banner")
    );
    add("About hero image", content.about.hero_image_url, "About and stats");
    add("About section image", content.about.section_image_url, "About and stats");
    content.services.forEach((service) => {
      add(`${service.title} card image`, service.card_image_url, "Services", {
        serviceSlug: service.slug,
      });
      add(`${service.title} page image`, service.hero_image_url, "Services", {
        serviceSlug: service.slug,
      });
    });
    add("Team page banner image", content.teamPage.hero_image_url, "Our team");
    content.team.forEach((member) => {
      add(`${member.staff_type} profile photo`, member.image_url, "Our team", {
        teamKey: member.key,
      });
      add(`${member.staff_type} homepage photo`, member.home_image_url, "Our team", {
        teamKey: member.key,
      });
    });
    return items;
  }, [content]);

  // Refresh par URL hash se section wapas lao, aur browser back/forward ko follow karo
  useEffect(() => {
    const syncFromHash = () => setSection(sectionFromLocation());
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  // Naya service abhi sirf is page ki memory mein hai: refresh / tab band karne se pehle browser warning de
  const hasUnsavedService = Boolean(content?.services.some((service) => service._originalSlug === null));
  useEffect(() => {
    if (!hasUnsavedService) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsavedService]);

  function navigateSection(nextSection, options = {}) {
    setSection(nextSection);
    const nextHash = nextSection === "Dashboard" ? "" : `#${sectionToHash(nextSection)}`;
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, "", `${window.location.pathname}${window.location.search}${nextHash}`);
    }
    setIntent({ key: Date.now(), ...options });
    setMessage("");
    setError("");
    setMobileMenuOpen(false);
  }

  function manageMediaItem(item) {
    if (item.serviceSlug) setServiceSlug(item.serviceSlug);
    if (item.teamKey) setTeamKey(item.teamKey);
    navigateSection(item.sectionId);
  }

  function updateRecord(sectionKey, record, changes, keyName) {
    setContent((current) => ({
      ...current,
      [sectionKey]: current[sectionKey].map((item) =>
        item[keyName] === record[keyName] ? { ...item, ...changes } : item
      ),
    }));
  }

  function updateSelectedService(changes) {
    if (!selectedService) return;
    // Bani hui service ka slug lock hai (bookings, workers aur purane links isi se jude hain)
    if (changes.slug !== undefined && selectedService._originalSlug !== null) return;
    if (
      changes.slug !== undefined &&
      content.services.some((service) => service !== selectedService && service.slug === changes.slug)
    ) {
      setError("A service with this URL slug already exists.");
      return;
    }

    updateRecord("services", selectedService, changes, "slug");
    if (changes.slug !== undefined) {
      setError("");
      if (changes.slug !== selectedService.slug) setServiceSlug(changes.slug);
    }
  }

  function addService() {
    const draft = createServiceDraft(content.services);
    setContent((current) => ({ ...current, services: [...current.services, draft] }));
    setServiceSlug(draft.slug);
    setMessage("");
    setError("");
  }

  function discardNewService() {
    if (!selectedService || selectedService._originalSlug !== null) return;
    const remaining = content.services.filter((service) => service.slug !== selectedService.slug);
    setContent((current) => ({ ...current, services: remaining }));
    setServiceSlug(remaining[0]?.slug || "");
    setMessage("");
    setError("");
  }

  async function toggleFeatured(service, featured_on_homepage) {
    if (!supabase) return;
    if (service._originalSlug === null) {
      updateSelectedService({ featured_on_homepage });
      return;
    }

    await saveContent("Homepage featured status", async () => {
      const { data: updatedService, error: saveError } = await supabase
        .from("services")
        .update({ featured_on_homepage })
        .eq("slug", service._originalSlug)
        .select("slug")
        .maybeSingle();
      if (saveError) throw new Error(`Could not update featured status: ${saveError.message}`);
      if (!updatedService) throw new Error("Could not update featured status: the service no longer exists.");
      updateRecord("services", service, { featured_on_homepage }, "slug");
    });
  }

  async function deleteService() {
    if (!supabase || !selectedService || selectedService._originalSlug === null) return;

    const deletingSlug = selectedService.slug;
    const title = selectedService.title || "this service";
    setError("");
    setMessage("");

    // Chalu bookings (New / Confirmed) wali service delete nahi hoti; database bhi yahi check karta hai
    const [activeResult, totalResult] = await Promise.all([
      supabase
        .from("contact_inquiries")
        .select("id", { count: "exact", head: true })
        .eq("service_slug", deletingSlug)
        .in("status", ["New", "Confirmed"]),
      supabase
        .from("contact_inquiries")
        .select("id", { count: "exact", head: true })
        .eq("service_slug", deletingSlug),
    ]);
    const countError = activeResult.error || totalResult.error;
    if (countError) {
      setError(`Could not check bookings for this service: ${countError.message}`);
      return;
    }
    const active = activeResult.count ?? 0;
    const total = totalResult.count ?? 0;
    if (active > 0) {
      setError(
        `“${title}” has ${active} open booking${active === 1 ? "" : "s"} (New or Confirmed). ` +
          "Complete or cancel them in Bookings before deleting this service."
      );
      return;
    }

    const history = total
      ? `\n\n${total} past booking${total === 1 ? "" : "s"} will keep the service name in their history.`
      : "";
    if (
      !window.confirm(
        `Delete “${title}”?\n\nIt will be removed from the website, the booking form and workers' service lists.${history}\n\nThis cannot be undone.`
      )
    ) {
      return;
    }

    await saveContent("Service", async () => {
      const { data: deletedService, error: deleteError } = await supabase
        .from("services")
        .delete()
        .eq("slug", deletingSlug)
        .select("slug")
        .maybeSingle();
      if (deleteError) {
        if (deleteError.message?.includes("SERVICE_HAS_ACTIVE_BOOKINGS")) {
          throw new Error("This service has open bookings. Complete or cancel them in Bookings before deleting it.");
        }
        throw new Error(`Could not delete service: ${deleteError.message}`);
      }
      if (!deletedService) throw new Error("Could not delete service: the service no longer exists.");

      const remaining = content.services.filter((service) => service.slug !== deletingSlug);
      setContent((current) => ({ ...current, services: remaining }));
      setServiceSlug(remaining[0]?.slug || "");
    }, "deleted");
  }

  async function signIn(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) {
      setError("Sign-in failed. Check the email and password, and confirm the account is authorized.");
    }
  }

  async function uploadImage(file) {
    setUploads((count) => count + 1);
    try {
      const authResponse = await fetch("/api/imagekit-auth", { cache: "no-store" });
      const authData = await authResponse.json();
      if (!authResponse.ok) throw new Error(authData.error || "Could not authorize the image upload.");

      const fileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      const payload = new FormData();
      payload.append("file", file);
      payload.append("fileName", `${Date.now()}-${fileName}`);
      payload.append("folder", "/pureshines/site-content");
      payload.append("publicKey", authData.publicKey);
      payload.append("token", authData.token);
      payload.append("expire", String(authData.expire));
      payload.append("signature", authData.signature);

      const uploadResponse = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
        method: "POST",
        body: payload,
      });
      const uploaded = await uploadResponse.json();
      if (!uploadResponse.ok) {
        throw new Error(uploaded.message || uploaded.help || "ImageKit could not upload this file.");
      }

      const endpoint = process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT?.replace(/\/+$/, "");
      if (!endpoint || !uploaded.url?.startsWith(endpoint)) {
        throw new Error("The returned image URL does not match the configured ImageKit endpoint.");
      }
      return uploaded.url;
    } finally {
      setUploads((count) => Math.max(0, count - 1));
    }
  }

  async function saveContent(label, saveOperation, action = "saved") {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await saveOperation();
      setMessage(`${label} ${action}. Published pages will refresh automatically.`);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function saveCurrentSection() {
    if (!supabase || !content) return;
    if (uploads) {
      setError("Wait for image uploads to finish before saving.");
      return;
    }

    if (section === "Home banner") {
      await saveContent("Homepage banner", async () => {
        const slidesError = bannerSlidesError(content.banner.slides);
        if (slidesError) throw new Error(slidesError);
        const { error: saveError } = await supabase.from("home_banner").upsert(stripSlideKeys(content.banner));
        if (saveError) throw new Error(`Could not save homepage banner: ${saveError.message}`);
      });
    } else if (section === "About and stats") {
      await saveContent("About content and stats", async () => {
        const results = await Promise.all([
          supabase.from("about_content").upsert(content.about),
          supabase.from("site_stats").upsert(content.stats),
        ]);
        const failed = results.find((result) => result.error);
        if (failed) throw new Error(`Could not save About content: ${failed.error.message}`);
      });
    } else if (section === "Services" && selectedService) {
      const validationError = validateService(selectedService);
      if (validationError) {
        setError(validationError);
        setMessage("");
        return;
      }

      const { _originalSlug, ...rest } = selectedService;
      // Packages saaf JSON mein (form ke text values -> numbers)
      const serviceValues = { ...rest, price_options: cleanPriceOptions(rest.price_options ?? []) };
      const wasNew = _originalSlug === null;
      await saveContent(wasNew ? "Service" : selectedService.title, async () => {
        // Bani hui service: sirf update (slug lock hai). Upsert nahi, taaki delete ho chuki service wapas na ban jaaye.
        const { slug: _slug, ...changes } = serviceValues;
        const saveResult = wasNew
          ? await supabase.from("services").insert(serviceValues).select("slug").single()
          : await supabase.from("services").update(changes).eq("slug", _originalSlug).select("slug").maybeSingle();
        if (saveResult.error) {
          if (saveResult.error.code === "23505") {
            throw new Error("A service with this URL slug already exists. Choose a different slug.");
          }
          throw new Error(`Could not save service: ${saveResult.error.message}`);
        }
        if (!saveResult.data) {
          throw new Error("Could not save service: it no longer exists. Refresh the page to see the current services.");
        }
        setContent((current) => ({
          ...current,
          services: current.services.map((service) =>
            service.slug === selectedService.slug
              ? { ...service, _originalSlug: selectedService.slug }
              : service
          ),
        }));
      });
    } else if (section === "Our team" && selectedTeamMember) {
      await saveContent("Our Team content", async () => {
        const results = await Promise.all([
          supabase.from("team_page_content").upsert(content.teamPage),
          supabase.from("team_profiles").upsert(selectedTeamMember, { onConflict: "key" }),
        ]);
        const failed = results.find((result) => result.error);
        if (failed) throw new Error(`Could not save Our Team content: ${failed.error.message}`);
      });
    }
  }

  async function signOut() {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) setError(`Could not sign out: ${signOutError.message}`);
  }

  function imageUpload(file) {
    return uploadImage(file);
  }

  if (authState === "missing-config") {
    return (
      <main className="admin-login-shell">
        <section className="admin-login-panel">
          <AdminLoginIdentity />
          <h1>Connect the content dashboard</h1>
          <p>Supabase is not configured. Add the public project URL and anon key to `.env.local`, then restart Next.js.</p>
          <p className="admin-help">Use the variable names in `.env.example` and follow `supabase/SETUP.md` to apply the schema and authorize an admin account.</p>
          <Link className="admin-login-site-link" href="/">Return to Pure Shine</Link>
        </section>
      </main>
    );
  }

  if (authState === "checking" || authState === "loading-content") {
    return (
      <main className="admin-login-shell">
        <LoadingPanel>Verifying your admin session…</LoadingPanel>
      </main>
    );
  }

  if (authState === "error") {
    return (
      <main className="admin-login-shell">
        <section className="admin-login-panel">
          <AdminLoginIdentity />
          <h1>Dashboard unavailable</h1>
          <p className="admin-error" role="alert">{error}</p>
          <p className="admin-help">Check the Supabase setup, database migrations, and network connection.</p>
          {user && (
            <button className="admin-button admin-button-secondary" type="button" onClick={signOut}>
              Sign out
            </button>
          )}
        </section>
      </main>
    );
  }

  if (
    pathname === "/admin" &&
    (authState === "signed-out" || authState === "denied")
  ) {
    return (
      <main className="admin-login-shell">
        <LoadingPanel>Taking you to admin sign in…</LoadingPanel>
      </main>
    );
  }

  if (pathname === "/admin/login" && authState === "ready") {
    return (
      <main className="admin-login-shell">
        <LoadingPanel>Opening your dashboard…</LoadingPanel>
      </main>
    );
  }

  if (authState === "signed-out" || authState === "denied") {
    return (
      <main className="admin-login-shell">
        <section className="admin-login-panel">
          <AdminLoginIdentity />
          <h1>{authState === "denied" ? "Admin access required" : "Admin Dashboard"}</h1>
          <p>
            {authState === "denied"
              ? "This account is not on the Pure Shine admin list. Sign out and use an authorized account."
              : "Sign in with your authorized Pure Shine admin account to manage site content."}
          </p>
          {error && <p className="admin-error" role="alert">{error}</p>}
          {authState !== "denied" && (
            <form className="admin-form" onSubmit={signIn}>
              <AdminField label="Email address" name="email" autoComplete="email" required type="email" value={email} onChange={setEmail} />
              <div className="admin-field">
                <label htmlFor="admin-password">Password</label>
                <span className="admin-password-control">
                  <input
                    id="admin-password"
                    autoComplete="current-password"
                    name="password"
                    required
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                  <button
                    type="button"
                    className="admin-password-toggle"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((visible) => !visible)}
                  >
                    <AdminIcon name={showPassword ? "eyeOff" : "eye"} />
                  </button>
                </span>
              </div>
              <button className="admin-button admin-button-primary" type="submit" disabled={!supabase}>
                Sign in to dashboard
              </button>
            </form>
          )}
          {authState === "denied" && (
            <button className="admin-button admin-button-secondary" type="button" onClick={signOut}>
              Sign out
            </button>
          )}
          <Link className="admin-login-site-link" href="/">Return to Pure Shine</Link>
        </section>
      </main>
    );
  }

  if (!content) {
    return <main className="admin-login-shell"><LoadingPanel>Loading site content…</LoadingPanel></main>;
  }

  const updateAbout = (changes) =>
    setContent((current) => ({ ...current, about: { ...current.about, ...changes } }));
  const updateBanner = (changes) =>
    setContent((current) => ({ ...current, banner: { ...current.banner, ...changes } }));
  const showSaveBar = !toolSections.includes(section) && (section !== "Services" || Boolean(selectedService));
  const updateSlides = (getSlides) =>
    setContent((current) => ({
      ...current,
      banner: { ...current.banner, slides: getSlides(current.banner.slides) },
    }));
  const updateSlide = (index, changes) =>
    updateSlides((slides) => slides.map((slide, i) => (i === index ? { ...slide, ...changes } : slide)));
  const addSlide = () =>
    updateSlides((slides) =>
      slides.length >= MAX_BANNER_SLIDES
        ? slides
        : [...slides, withSlideKey({ image_url: "", alt: "", position: "center" })]
    );
  const removeSlide = (index) =>
    updateSlides((slides) => (slides.length <= 1 ? slides : slides.filter((_, i) => i !== index)));
  const moveSlide = (index, direction) =>
    updateSlides((slides) => {
      const target = index + direction;
      if (target < 0 || target >= slides.length) return slides;
      const next = [...slides];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  const updateTeamPage = (changes) =>
    setContent((current) => ({ ...current, teamPage: { ...current.teamPage, ...changes } }));

  return (
    <main
      className={`admin-shell${sidebarCollapsed ? " is-sidebar-collapsed" : ""}${mobileMenuOpen ? " is-mobile-menu-open" : ""}`}
    >
      {mobileMenuOpen && (
        <button
          type="button"
          className="admin-sidebar-scrim"
          aria-label="Close navigation"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">
          <Link href="/admin" className="admin-brand-link" aria-label="Pure Shine admin home">
            <span className="admin-brand-mark"><AdminIcon name="shield" /></span>
            <Image src={logo} alt="Pure Shine" className="admin-sidebar-logo" priority />
          </Link>
          <button
            type="button"
            className="admin-sidebar-collapse"
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={sidebarCollapsed}
            onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
          >
            <AdminIcon name="chevron" />
          </button>
          <button
            type="button"
            className="admin-sidebar-close"
            aria-label="Close navigation"
            onClick={() => setMobileMenuOpen(false)}
          >
            <AdminIcon name="chevron" />
          </button>
        </div>
        <nav className="admin-nav" id="admin-navigation" aria-label="Admin sections">
          {navigationGroups.map((group) => (
            <div className="admin-nav-group" key={group.label} aria-label={group.label}>
              <p className="admin-nav-group-label">{group.label}</p>
              {group.items.map((item) => {
                const badge = item.id === "Bookings" ? newBookings : item.id === "Inquiries" ? newInquiries : 0;
                return (
                <button
                  key={item.id}
                  type="button"
                  className="admin-nav-item"
                  aria-label={badge ? `${item.label}, ${badge} new` : item.label}
                  aria-current={section === item.id ? "page" : undefined}
                  title={sidebarCollapsed ? (badge ? `${item.label} (${badge} new)` : item.label) : undefined}
                  onClick={() => navigateSection(item.id)}
                >
                  <AdminIcon name={item.icon} />
                  <span>{item.label}</span>
                  {badge > 0 && (
                    <span className="admin-nav-badge" aria-hidden="true">
                      {badge > 99 ? "99+" : badge}
                    </span>
                  )}
                </button>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="admin-sidebar-footer">
          <span className="admin-sidebar-footer-copy">Content is managed securely</span>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-header">
          <div className="admin-header-title">
            <button
              type="button"
              className="admin-mobile-menu"
              aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={mobileMenuOpen}
              aria-controls="admin-navigation"
              onClick={() => setMobileMenuOpen((open) => !open)}
            >
              <AdminIcon name="menu" />
            </button>
            <h1>{sectionTitles[section]}</h1>
            <Link className="admin-preview-link" href="/" target="_blank" rel="noreferrer">
              <AdminIcon name="external" />
              <span>View Site</span>
            </Link>
          </div>
          <div className="admin-header-account">
            <span className="admin-user-avatar" aria-hidden="true">
              {user?.email?.[0]?.toUpperCase() ?? "A"}
            </span>
            <span className="admin-user-details">
              <strong>{user?.email}</strong>
              <small>Site administrator</small>
            </span>
            <button type="button" className="admin-logout" onClick={signOut}>
              <AdminIcon name="logout" />
              <span>Log out</span>
            </button>
          </div>
        </header>

        <div className="admin-content">
          {section === "Dashboard" && supabase && <AdminHome supabase={supabase} onNavigate={navigateSection} />}

          {section === "Home banner" && (
            <div className="admin-editor">
              <section className="admin-section">
                <h2>Banner copy</h2>
                <p>Keep the current headline line breaks to preserve the hero composition.</p>
                <AdminField
                  label="Headline"
                  multiline
                  rows={3}
                  value={content.banner.headline}
                  onChange={(value) => updateBanner({ headline: value })}
                />
                <AdminField
                  label="Description"
                  multiline
                  value={content.banner.description}
                  onChange={(value) => updateBanner({ description: value })}
                />
                <ArabicSection>
                  <AdminField
                    label="Headline (Arabic)"
                    multiline
                    rows={3}
                    dir="rtl"
                    value={content.banner.ar?.headline}
                    onChange={(value) => updateBanner(withAr(content.banner, "headline", value))}
                  />
                  <AdminField
                    label="Description (Arabic)"
                    multiline
                    dir="rtl"
                    value={content.banner.ar?.description}
                    onChange={(value) => updateBanner(withAr(content.banner, "description", value))}
                  />
                </ArabicSection>
              </section>
              <section className="admin-section">
                <h2>Banner images</h2>
                <p>
                  The first banner shows first when the page opens. You can have up to {MAX_BANNER_SLIDES} banners;
                  fewer banners keep the homepage fast.
                </p>
                <div className="admin-image-grid">
                  {content.banner.slides.map((slide, index, slides) => {
                    const customPosition =
                      slide.position && !bannerPositions.some((option) => option.value === slide.position);
                    return (
                      <div className="admin-image-card admin-banner-card" key={slide._key}>
                        <div className="admin-banner-card-head">
                          <span className="admin-field-label">Banner {index + 1}</span>
                          <div className="admin-banner-card-actions">
                            <button
                              type="button"
                              className="admin-button admin-button-secondary admin-banner-move"
                              onClick={() => moveSlide(index, -1)}
                              disabled={index === 0}
                              aria-label={`Move banner ${index + 1} up`}
                              title="Move up"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              className="admin-button admin-button-secondary admin-banner-move"
                              onClick={() => moveSlide(index, 1)}
                              disabled={index === slides.length - 1}
                              aria-label={`Move banner ${index + 1} down`}
                              title="Move down"
                            >
                              ↓
                            </button>
                            <button
                              type="button"
                              className="admin-button admin-button-danger"
                              onClick={() => removeSlide(index)}
                              disabled={slides.length <= 1}
                              title={slides.length <= 1 ? "At least one banner is required" : undefined}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                        <AdminImageField
                          label="Image"
                          value={slide.image_url}
                          onChange={(image_url) => updateSlide(index, { image_url })}
                          onUpload={imageUpload}
                        />
                        <AdminField
                          label="Image description"
                          value={slide.alt}
                          onChange={(alt) => updateSlide(index, { alt })}
                        />
                        <label className="admin-field">
                          <span>Photo focus on phones</span>
                          <select
                            value={slide.position || "center"}
                            onChange={(event) => updateSlide(index, { position: event.target.value })}
                          >
                            {bannerPositions.map((option) => (
                              <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                            {customPosition && <option value={slide.position}>Current ({slide.position})</option>}
                          </select>
                        </label>
                      </div>
                    );
                  })}
                </div>
                <button
                  type="button"
                  className="admin-button admin-button-secondary admin-banner-add"
                  onClick={addSlide}
                  disabled={content.banner.slides.length >= MAX_BANNER_SLIDES}
                >
                  {content.banner.slides.length >= MAX_BANNER_SLIDES
                    ? `Maximum ${MAX_BANNER_SLIDES} banners`
                    : "+ Add banner"}
                </button>
              </section>
            </div>
          )}

          {section === "About and stats" && (
            <div className="admin-editor">
              <section className="admin-section">
                <h2>Homepage About section</h2>
                <AdminField label="Heading" value={content.about.homepage_title} onChange={(value) => updateAbout({ homepage_title: value })} />
                <AdminField label="Description" multiline value={content.about.homepage_body} onChange={(value) => updateAbout({ homepage_body: value })} />
                <ArabicSection>
                  <AdminField label="Heading (Arabic)" dir="rtl" placeholder={aboutAr.homepage_title} value={content.about.ar?.homepage_title} onChange={(value) => updateAbout(withAr(content.about, "homepage_title", value))} />
                  <AdminField label="Description (Arabic)" multiline dir="rtl" placeholder={aboutAr.homepage_body} value={content.about.ar?.homepage_body} onChange={(value) => updateAbout(withAr(content.about, "homepage_body", value))} />
                </ArabicSection>
              </section>
              <section className="admin-section">
                <h2>About Us page</h2>
                <div className="admin-field-grid">
                  <AdminField label="Hero title" value={content.about.hero_title} onChange={(value) => updateAbout({ hero_title: value })} />
                  <AdminField label="Hero highlight" value={content.about.hero_highlight} onChange={(value) => updateAbout({ hero_highlight: value })} />
                </div>
                <AdminField label="Hero description" multiline value={content.about.hero_body} onChange={(value) => updateAbout({ hero_body: value })} />
                <AdminField label="Section heading" value={content.about.intro_heading} onChange={(value) => updateAbout({ intro_heading: value })} />
                <AdminLinesField
                  label="Section paragraphs"
                  values={content.about.intro_paragraphs}
                  onChange={(intro_paragraphs) => updateAbout({ intro_paragraphs })}
                  rows={6}
                />
                <ArabicSection>
                  <div className="admin-field-grid">
                    <AdminField label="Hero title (Arabic)" dir="rtl" placeholder={aboutAr.hero_title} value={content.about.ar?.hero_title} onChange={(value) => updateAbout(withAr(content.about, "hero_title", value))} />
                    <AdminField label="Hero highlight (Arabic)" dir="rtl" placeholder={aboutAr.hero_highlight} value={content.about.ar?.hero_highlight} onChange={(value) => updateAbout(withAr(content.about, "hero_highlight", value))} />
                  </div>
                  <AdminField label="Hero description (Arabic)" multiline dir="rtl" placeholder={aboutAr.hero_body} value={content.about.ar?.hero_body} onChange={(value) => updateAbout(withAr(content.about, "hero_body", value))} />
                  <AdminField label="Section heading (Arabic)" dir="rtl" placeholder={aboutAr.intro_heading} value={content.about.ar?.intro_heading} onChange={(value) => updateAbout(withAr(content.about, "intro_heading", value))} />
                  <AdminLinesField
                    label="Section paragraphs (Arabic)"
                    dir="rtl"
                    rows={6}
                    placeholder={aboutAr.intro_paragraphs}
                    values={content.about.ar?.intro_paragraphs}
                    onChange={(value) => updateAbout(withAr(content.about, "intro_paragraphs", value))}
                  />
                </ArabicSection>
                <div className="admin-image-grid">
                  <AdminImageField
                    label="About hero image"
                    value={content.about.hero_image_url}
                    onChange={(hero_image_url) => updateAbout({ hero_image_url })}
                    onUpload={imageUpload}
                  />
                  <AdminImageField
                    label="About section image"
                    value={content.about.section_image_url}
                    onChange={(section_image_url) => updateAbout({ section_image_url })}
                    onUpload={imageUpload}
                  />
                </div>
              </section>
              <section className="admin-section">
                <h2>About stats</h2>
                <div className="admin-stats-grid">
                  {content.stats.map((stat, index) => (
                    <div className="admin-stat-row" key={stat.id}>
                      <AdminField
                        label={`Stat ${index + 1}`}
                        value={stat.top_text}
                        onChange={(top_text) => updateRecord("stats", stat, { top_text }, "id")}
                      />
                      <AdminField
                        label="Supporting text"
                        value={stat.bottom_text}
                        onChange={(bottom_text) => updateRecord("stats", stat, { bottom_text }, "id")}
                      />
                      <AdminField
                        label={`Stat ${index + 1} (Arabic)`}
                        dir="rtl"
                        placeholder={statsAr[`${stat.top_text}|${stat.bottom_text}`]?.top_text}
                        value={stat.ar?.top_text}
                        onChange={(value) => updateRecord("stats", stat, withAr(stat, "top_text", value), "id")}
                      />
                      <AdminField
                        label="Supporting text (Arabic)"
                        dir="rtl"
                        placeholder={statsAr[`${stat.top_text}|${stat.bottom_text}`]?.bottom_text}
                        value={stat.ar?.bottom_text}
                        onChange={(value) => updateRecord("stats", stat, withAr(stat, "bottom_text", value), "id")}
                      />
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {section === "Services" && (
            <div className="admin-editor">
              <section className="admin-section">
                <div className="admin-service-toolbar">
                  <div>
                    <h2>Services</h2>
                    <p>Create, update, and publish every service card and page.</p>
                  </div>
                  <div className="admin-service-toolbar-actions">
                    <button type="button" className="admin-button admin-button-secondary" onClick={addService}>
                      Add service
                    </button>
                    {selectedService?._originalSlug !== null && selectedService && (
                      <button
                        type="button"
                        className="admin-button admin-button-danger"
                        onClick={deleteService}
                        disabled={saving}
                      >
                        Delete service
                      </button>
                    )}
                  </div>
                </div>
                {content.services.length ? (
                  <label className="admin-field">
                    <span>Service to edit</span>
                    <select value={serviceSlug} onChange={(event) => setServiceSlug(event.target.value)}>
                      {content.services.map((service) => (
                        <option key={service.slug} value={service.slug}>
                          {service.title || "New service"}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <p className="admin-empty-state">No services yet. Add one to publish it on the Services page.</p>
                )}
              </section>

              {selectedService && (
                <>
                  <section className="admin-section">
                    <h2>Service card and page content</h2>
                    <div className="admin-field-grid">
                      <AdminField label="Service title" required value={selectedService.title} onChange={(title) => updateSelectedService({ title })} />
                      {selectedService._originalSlug === null ? (
                        <AdminField label="URL slug" required value={selectedService.slug} onChange={(slug) => updateSelectedService({ slug })} />
                      ) : (
                        <label className="admin-field">
                          <span>URL slug (locked)</span>
                          <input value={selectedService.slug} readOnly aria-readonly="true" className="admin-input-locked" />
                        </label>
                      )}
                    </div>
                    <p className="admin-help">
                      {selectedService._originalSlug === null
                        ? "Use lowercase letters, numbers, and hyphens. This is the public page address (/services/your-slug) and cannot be changed after the service is created."
                        : `Public page: /services/${selectedService.slug}. The slug is locked because bookings, workers and shared links use it.`}
                    </p>
                    <div className="admin-field-grid">
                      <label className="admin-field">
                        <span>Card icon</span>
                        <select
                          required
                          value={selectedService.icon}
                          onChange={(event) => updateSelectedService({ icon: event.target.value })}
                        >
                          {serviceIcons.map((icon) => <option key={icon} value={icon}>{icon}</option>)}
                        </select>
                      </label>
                      <AdminField
                        label="Display order"
                        type="number"
                        value={selectedService.sort_order}
                        onChange={(value) => updateSelectedService({ sort_order: Number(value) })}
                      />
                    </div>
                    <label className="admin-field">
                      <span>Service group</span>
                      <select
                        required
                        value={serviceCategory(selectedService)}
                        onChange={(event) => updateSelectedService({ category: event.target.value })}
                      >
                        {serviceGroups.map((group) => <option key={group.key} value={group.key}>{group.label}</option>)}
                      </select>
                    </label>
                    <p className="admin-help">Maintenance services do not ask for a woman or man staff type in the booking form.</p>
                    <label className="admin-field">
                      <span>Bookings per time slot</span>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        placeholder="Use default from Booking settings"
                        value={selectedService.slot_capacity ?? ""}
                        onChange={(event) =>
                          updateSelectedService({
                            slot_capacity: event.target.value === "" ? null : Number(event.target.value),
                          })
                        }
                      />
                    </label>
                    <p className="admin-help">How many customers can book this service in the same time slot. Leave empty to use the default.</p>
                    <AdminField label="Card description" required multiline value={selectedService.text} onChange={(text) => updateSelectedService({ text })} />
                    <AdminField label="Service page introduction" required multiline value={selectedService.intro} onChange={(intro) => updateSelectedService({ intro })} />
                    <AdminLinesField label="What's included" values={selectedService.includes} onChange={(includes) => updateSelectedService({ includes })} />
                    <AdminLinesField label="Suitable places" values={selectedService.ideal_for} onChange={(ideal_for) => updateSelectedService({ ideal_for })} rows={4} />
                    <ArabicSection>
                      <AdminField label="Service title (Arabic)" dir="rtl" placeholder={servicesAr[selectedService.slug]?.title} value={selectedService.ar?.title} onChange={(value) => updateSelectedService(withAr(selectedService, "title", value))} />
                      <AdminField label="Card description (Arabic)" multiline dir="rtl" placeholder={servicesAr[selectedService.slug]?.text} value={selectedService.ar?.text} onChange={(value) => updateSelectedService(withAr(selectedService, "text", value))} />
                      <AdminField label="Service page introduction (Arabic)" multiline dir="rtl" placeholder={servicesAr[selectedService.slug]?.intro} value={selectedService.ar?.intro} onChange={(value) => updateSelectedService(withAr(selectedService, "intro", value))} />
                      <AdminLinesField label="What's included (Arabic)" dir="rtl" placeholder={servicesAr[selectedService.slug]?.includes} values={selectedService.ar?.includes} onChange={(value) => updateSelectedService(withAr(selectedService, "includes", value))} />
                      <AdminLinesField label="Suitable places (Arabic)" dir="rtl" rows={4} placeholder={servicesAr[selectedService.slug]?.ideal_for} values={selectedService.ar?.ideal_for} onChange={(value) => updateSelectedService(withAr(selectedService, "ideal_for", value))} />
                    </ArabicSection>
                    <AdminField label="Service page image focal point" value={selectedService.hero_position} onChange={(hero_position) => updateSelectedService({ hero_position })} />
                    <p className="admin-help">Use a CSS position such as “center 60%” to adjust the service page image crop.</p>
                  </section>
                  <section className="admin-section admin-service-publishing">
                    <div>
                      <h2>Packages and prices</h2>
                      <p>
                        {selectedService._originalSlug === null
                          ? "Create this service first, then add its packages on the Prices page."
                          : selectedService.price_options?.length
                            ? `${selectedService.price_options.length} packages. Edit them on the Prices page.`
                            : "Price on quote. Add packages on the Prices page."}
                      </p>
                    </div>
                    {selectedService._originalSlug !== null && (
                      <button
                        type="button"
                        className="admin-button admin-button-secondary"
                        onClick={() => navigateSection("Prices")}
                      >
                        Open Prices
                      </button>
                    )}
                  </section>
                  <section className="admin-section">
                    <h2>Service images</h2>
                    <div className="admin-image-grid">
                      <AdminImageField
                        label="Service card image"
                        value={selectedService.card_image_url}
                        onChange={(card_image_url) => updateSelectedService({ card_image_url })}
                        onUpload={imageUpload}
                      />
                      <AdminImageField
                        label="Service page image"
                        value={selectedService.hero_image_url}
                        onChange={(hero_image_url) => updateSelectedService({ hero_image_url })}
                        onUpload={imageUpload}
                      />
                    </div>
                  </section>
                  <section className="admin-section admin-service-publishing">
                    <div>
                      <h2>Homepage visibility</h2>
                      <p>Featured services appear in the homepage “Our Services” section.</p>
                    </div>
                    <label className="admin-service-featured">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedService.featured_on_homepage)}
                        onChange={(event) => void toggleFeatured(selectedService, event.target.checked)}
                        disabled={saving}
                      />
                      <span>Featured on Homepage</span>
                    </label>
                    {selectedService._originalSlug === null && (
                      <p className="admin-help">The featured setting will be saved when you create this service.</p>
                    )}
                  </section>
                  {selectedService._originalSlug !== null && (
                    <section className="admin-section admin-service-delete">
                      <div>
                        <h2>Delete service</h2>
                        <p>
                          Removes this service from the website, the booking form and workers&apos; service lists.
                          Services with open (New or Confirmed) bookings cannot be deleted.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="admin-button admin-button-danger"
                        onClick={deleteService}
                        disabled={saving}
                      >
                        Delete service
                      </button>
                    </section>
                  )}
                  {selectedService._originalSlug === null && (
                    <div className="admin-service-delete">
                      <button type="button" className="admin-button admin-button-secondary" onClick={discardNewService}>
                        Discard new service
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {section === "Prices" && supabase && (
            <AdminPrices
              key={intent.key}
              supabase={supabase}
              services={content.services}
              onSaved={(slug, price_options) =>
                // Services editor ka save purane prices wapas na likh de
                setContent((current) => ({
                  ...current,
                  services: current.services.map((s) => (s._originalSlug === slug ? { ...s, price_options } : s)),
                }))
              }
            />
          )}

          {section === "Service areas" && supabase && <AdminAreas key={intent.key} supabase={supabase} />}

          {section === "Bookings" && supabase && (
            <AdminBookings
              key={intent.key}
              supabase={supabase}
              services={content.services}
              initialView={intent.view}
              initialPanel={intent.panel}
              initialStatus={intent.status}
            />
          )}

          {section === "Inquiries" && supabase && <AdminInquiries key={intent.key} supabase={supabase} initialStatus={intent.status} />}

          {section === "Customers" && supabase && <AdminCustomers key={intent.key} supabase={supabase} />}

          {section === "Workers" && supabase && (
            <AdminWorkers key={intent.key} supabase={supabase} services={content.services} startNew={intent.startNew} />
          )}

          {section === "Our team" && selectedTeamMember && (
            <div className="admin-editor">
              <section className="admin-section">
                <h2>Team page</h2>
                <div className="admin-field-grid">
                  <AdminField label="Hero title" value={content.teamPage.title} onChange={(value) => updateTeamPage({ title: value })} />
                  <AdminField label="Hero highlight" value={content.teamPage.highlight} onChange={(value) => updateTeamPage({ highlight: value })} />
                </div>
                <AdminField label="Hero description" multiline value={content.teamPage.description} onChange={(value) => updateTeamPage({ description: value })} />
                <AdminField label="Section heading" value={content.teamPage.intro_heading} onChange={(value) => updateTeamPage({ intro_heading: value })} />
                <AdminLinesField label="Section paragraphs" values={content.teamPage.intro_paragraphs} onChange={(intro_paragraphs) => updateTeamPage({ intro_paragraphs })} />
                <ArabicSection>
                  <div className="admin-field-grid">
                    <AdminField label="Hero title (Arabic)" dir="rtl" placeholder={teamPageAr.title} value={content.teamPage.ar?.title} onChange={(value) => updateTeamPage(withAr(content.teamPage, "title", value))} />
                    <AdminField label="Hero highlight (Arabic)" dir="rtl" placeholder={teamPageAr.highlight} value={content.teamPage.ar?.highlight} onChange={(value) => updateTeamPage(withAr(content.teamPage, "highlight", value))} />
                  </div>
                  <AdminField label="Hero description (Arabic)" multiline dir="rtl" placeholder={teamPageAr.description} value={content.teamPage.ar?.description} onChange={(value) => updateTeamPage(withAr(content.teamPage, "description", value))} />
                  <AdminField label="Section heading (Arabic)" dir="rtl" placeholder={teamPageAr.intro_heading} value={content.teamPage.ar?.intro_heading} onChange={(value) => updateTeamPage(withAr(content.teamPage, "intro_heading", value))} />
                  <AdminLinesField label="Section paragraphs (Arabic)" dir="rtl" placeholder={teamPageAr.intro_paragraphs} values={content.teamPage.ar?.intro_paragraphs} onChange={(value) => updateTeamPage(withAr(content.teamPage, "intro_paragraphs", value))} />
                </ArabicSection>
                <AdminImageField
                  label="Team page banner image"
                  value={content.teamPage.hero_image_url}
                  onChange={(hero_image_url) => updateTeamPage({ hero_image_url })}
                  onUpload={imageUpload}
                />
              </section>
              <section className="admin-section">
                <h2>Team profiles</h2>
                <label className="admin-field">
                  <span>Team member</span>
                  <select value={teamKey} onChange={(event) => setTeamKey(event.target.value)}>
                    {content.team.map((member) => (
                      <option key={member.key} value={member.key}>{member.staff_type}</option>
                    ))}
                  </select>
                </label>
                <AdminField label="Profile title" value={selectedTeamMember.title} onChange={(title) => updateRecord("team", selectedTeamMember, { title }, "key")} />
                <AdminField label="Profile description" multiline value={selectedTeamMember.text} onChange={(text) => updateRecord("team", selectedTeamMember, { text }, "key")} />
                <AdminLinesField label="Profile highlights" values={selectedTeamMember.points} onChange={(points) => updateRecord("team", selectedTeamMember, { points }, "key")} />
                <ArabicSection>
                  <AdminField label="Profile title (Arabic)" dir="rtl" placeholder={teamProfilesAr[selectedTeamMember.key]?.title} value={selectedTeamMember.ar?.title} onChange={(value) => updateRecord("team", selectedTeamMember, withAr(selectedTeamMember, "title", value), "key")} />
                  <AdminField label="Profile description (Arabic)" multiline dir="rtl" placeholder={teamProfilesAr[selectedTeamMember.key]?.text} value={selectedTeamMember.ar?.text} onChange={(value) => updateRecord("team", selectedTeamMember, withAr(selectedTeamMember, "text", value), "key")} />
                  <AdminLinesField label="Profile highlights (Arabic)" dir="rtl" placeholder={teamProfilesAr[selectedTeamMember.key]?.points} values={selectedTeamMember.ar?.points} onChange={(value) => updateRecord("team", selectedTeamMember, withAr(selectedTeamMember, "points", value), "key")} />
                </ArabicSection>
                <div className="admin-image-grid">
                  <AdminImageField
                    label="Profile photo"
                    value={selectedTeamMember.image_url}
                    onChange={(image_url) => updateRecord("team", selectedTeamMember, { image_url }, "key")}
                    onUpload={imageUpload}
                  />
                  <AdminImageField
                    label="Homepage team photo"
                    value={selectedTeamMember.home_image_url}
                    onChange={(home_image_url) => updateRecord("team", selectedTeamMember, { home_image_url }, "key")}
                    onUpload={imageUpload}
                  />
                </div>
              </section>
            </div>
          )}

          {section === "Media library" && (
            <section className="admin-media-library">
              <div className="admin-media-intro">
                <h2>Media Library</h2>
                <p>Images used across your site. Open an image editor to replace a photo or upload a new one.</p>
              </div>
              {mediaItems.length ? (
                <div className="admin-media-grid">
                  {mediaItems.map((item) => (
                    <article className="admin-media-item" key={`${item.sectionId}-${item.label}`}>
                      <div className="admin-media-preview">
                        <img src={item.url} alt={item.label} loading="lazy" />
                      </div>
                      <div className="admin-media-item-details">
                        <div>
                          <h3>{item.label}</h3>
                          <p>{sectionTitles[item.sectionId]}</p>
                        </div>
                        <button
                          type="button"
                          className="admin-media-manage"
                          onClick={() => manageMediaItem(item)}
                        >
                          Edit image
                          <AdminIcon name="chevron" />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="admin-empty-state">No images are connected to your site content yet.</p>
              )}
            </section>
          )}

          {!showSaveBar && (error || message) && (
            <p className={error ? "admin-error admin-feedback" : "admin-success admin-feedback"} role={error ? "alert" : "status"}>
              {error || message}
            </p>
          )}
          {showSaveBar && (
            <div className="admin-save-bar">
              {/* Error save button ke saath hi dikhe; lambe form mein neeche chhupa na rahe */}
              {(error || message) && (
                <p className={error ? "admin-error admin-feedback" : "admin-success admin-feedback"} role={error ? "alert" : "status"}>
                  {error || message}
                </p>
              )}
              <span>
                {section === "Services" && selectedService?._originalSlug === null
                  ? "This service is not saved yet. Click “Create service” to publish it."
                  : "Changes are published when you save."}
              </span>
              <button
                type="button"
                className="admin-button admin-button-primary"
                onClick={saveCurrentSection}
                disabled={saving || uploads > 0}
              >
                {saving ? "Saving…" : uploads ? "Uploading…" : section === "Services" && selectedService?._originalSlug === null ? "Create service" : "Save changes"}
              </button>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
