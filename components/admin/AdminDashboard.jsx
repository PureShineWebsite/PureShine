"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import logo from "@/public/images/logo.png";
import AdminImageField from "@/components/admin/AdminImageField";
import { AdminField, AdminLinesField } from "@/components/admin/AdminField";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

const navigationGroups = [
  {
    label: "Website content",
    items: [
      { id: "Home banner", label: "Home Banner", icon: "home" },
      { id: "About and stats", label: "About & Stats", icon: "about" },
      { id: "Services", label: "Services", icon: "services" },
      { id: "Our team", label: "Our Team", icon: "team" },
    ],
  },
  {
    label: "Assets",
    items: [{ id: "Media library", label: "Media Library", icon: "media" }],
  },
];
const sectionTitles = Object.fromEntries(
  navigationGroups.flatMap((group) => group.items.map((item) => [item.id, item.label]))
);
const iconPaths = {
  home: ["M3 10.5 12 3l9 7.5M5.5 9.5V21h13V9.5M9.5 21v-7h5v7"],
  about: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 11v5M12 7h.01"],
  services: ["M4 7.5h16v13H4zM8 7.5V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2.5M4 12h16M10 12v2h4v-2"],
  team: ["M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM16 4.2a3.5 3.5 0 0 1 0 6.6M17 15h.5a3.5 3.5 0 0 1 3.5 3.5V20"],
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
      <Image src={logo} alt="Pure Shines" className="admin-login-logo" priority />
    </div>
  );
}

export default function AdminDashboard() {
  const pathname = usePathname();
  const router = useRouter();
  const [supabase, setSupabase] = useState(null);
  const [authState, setAuthState] = useState(configured ? "checking" : "missing-config");
  const [user, setUser] = useState(null);
  const [content, setContent] = useState(null);
  const [section, setSection] = useState("Home banner");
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
      banner: queryError(bannerResult, "Could not load the homepage banner"),
      about: queryError(aboutResult, "Could not load About content"),
      stats: queryError(statsResult, "Could not load About stats"),
      services: queryError(servicesResult, "Could not load services"),
      teamPage: queryError(teamPageResult, "Could not load Our Team content"),
      team: queryError(teamResult, "Could not load team profiles"),
    };

    if (
      !nextContent.stats.length ||
      !nextContent.services.length ||
      !nextContent.team.length ||
      !nextContent.banner.slides?.length
    ) {
      throw new Error("CMS seed data is incomplete. Run supabase/seed.sql and refresh this page.");
    }

    setContent(nextContent);
    setServiceSlug((current) => current || nextContent.services[0].slug);
    setTeamKey((current) => current || nextContent.team[0].key);
  }, []);

  const verifyUser = useCallback(
    async (client, candidate) => {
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
    } = client.auth.onAuthStateChange((_event, session) => {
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

  function navigateSection(nextSection) {
    setSection(nextSection);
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

  async function saveContent(label, saveOperation) {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await saveOperation();
      setMessage(`${label} saved. Published pages will refresh automatically.`);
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
        const { error: saveError } = await supabase.from("home_banner").upsert(content.banner);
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
      await saveContent(selectedService.title, async () => {
        const { error: saveError } = await supabase
          .from("services")
          .upsert(selectedService, { onConflict: "slug" });
        if (saveError) throw new Error(`Could not save service: ${saveError.message}`);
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
          <Link className="admin-login-site-link" href="/">Return to Pure Shines</Link>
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
              ? "This account is not on the Pure Shines admin list. Sign out and use an authorized account."
              : "Sign in with your authorized Pure Shines admin account to manage site content."}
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
          <Link className="admin-login-site-link" href="/">Return to Pure Shines</Link>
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
          <Link href="/admin" className="admin-brand-link" aria-label="Pure Shines admin home">
            <span className="admin-brand-mark"><AdminIcon name="shield" /></span>
            <Image src={logo} alt="Pure Shines" className="admin-sidebar-logo" priority />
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
              {group.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="admin-nav-item"
                  aria-label={item.label}
                  aria-current={section === item.id ? "page" : undefined}
                  title={sidebarCollapsed ? item.label : undefined}
                  onClick={() => navigateSection(item.id)}
                >
                  <AdminIcon name={item.icon} />
                  <span>{item.label}</span>
                </button>
              ))}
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
              </section>
              <section className="admin-section">
                <h2>Banner images</h2>
                <div className="admin-image-grid">
                  {content.banner.slides.map((slide, index) => (
                    <div className="admin-image-card" key={`${slide.image_url}-${index}`}>
                      <AdminImageField
                        label={`Banner image ${index + 1}`}
                        value={slide.image_url}
                        onChange={(image_url) =>
                          updateBanner({
                            slides: content.banner.slides.map((item, itemIndex) =>
                              itemIndex === index ? { ...item, image_url } : item
                            ),
                          })
                        }
                        onUpload={imageUpload}
                      />
                      <AdminField
                        label="Image description"
                        value={slide.alt}
                        onChange={(alt) =>
                          updateBanner({
                            slides: content.banner.slides.map((item, itemIndex) =>
                              itemIndex === index ? { ...item, alt } : item
                            ),
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {section === "About and stats" && (
            <div className="admin-editor">
              <section className="admin-section">
                <h2>Homepage About section</h2>
                <AdminField label="Heading" value={content.about.homepage_title} onChange={(value) => updateAbout({ homepage_title: value })} />
                <AdminField label="Description" multiline value={content.about.homepage_body} onChange={(value) => updateAbout({ homepage_body: value })} />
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
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {section === "Services" && selectedService && (
            <div className="admin-editor">
              <section className="admin-section">
                <h2>Choose a service</h2>
                <label className="admin-field">
                  <span>Service</span>
                  <select value={serviceSlug} onChange={(event) => setServiceSlug(event.target.value)}>
                    {content.services.map((service) => (
                      <option key={service.slug} value={service.slug}>{service.title}</option>
                    ))}
                  </select>
                </label>
              </section>
              <section className="admin-section">
                <h2>Service content</h2>
                <AdminField label="Title" value={selectedService.title} onChange={(title) => updateRecord("services", selectedService, { title }, "slug")} />
                <AdminField label="Card description" multiline value={selectedService.text} onChange={(text) => updateRecord("services", selectedService, { text }, "slug")} />
                <AdminField label="Service page introduction" multiline value={selectedService.intro} onChange={(intro) => updateRecord("services", selectedService, { intro }, "slug")} />
                <AdminLinesField label="What's included" values={selectedService.includes} onChange={(includes) => updateRecord("services", selectedService, { includes }, "slug")} />
                <AdminLinesField label="Suitable places" values={selectedService.ideal_for} onChange={(ideal_for) => updateRecord("services", selectedService, { ideal_for }, "slug")} rows={4} />
              </section>
              <section className="admin-section">
                <h2>Service images</h2>
                <div className="admin-image-grid">
                  <AdminImageField
                    label="Homepage service card image"
                    value={selectedService.card_image_url}
                    onChange={(card_image_url) => updateRecord("services", selectedService, { card_image_url }, "slug")}
                    onUpload={imageUpload}
                  />
                  <AdminImageField
                    label="Service page image"
                    value={selectedService.hero_image_url}
                    onChange={(hero_image_url) => updateRecord("services", selectedService, { hero_image_url }, "slug")}
                    onUpload={imageUpload}
                  />
                </div>
              </section>
            </div>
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

          {(error || message) && (
            <p className={error ? "admin-error admin-feedback" : "admin-success admin-feedback"} role={error ? "alert" : "status"}>
              {error || message}
            </p>
          )}
          {section !== "Media library" && (
            <div className="admin-save-bar">
              <span>Changes are published when you save.</span>
              <button
                type="button"
                className="admin-button admin-button-primary"
                onClick={saveCurrentSection}
                disabled={saving || uploads > 0}
              >
                {saving ? "Saving…" : uploads ? "Uploading…" : "Save changes"}
              </button>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
