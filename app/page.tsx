"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Code2,
  Link2,
  Play,
  RefreshCw,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { Bricolage_Grotesque } from "next/font/google";
import "./linkdrop.css";
import { demoLinks, parseSheetCsv, type LinkItem } from "@/lib/sheets";

/* ─────────────────────────────────────────────
   ✏️  EDIT THIS SECTION — your links & profile
   ───────────────────────────────────────────── */
const SOCIAL_LINKS = {
  instagram: "https://www.instagram.com/its_habeeb_hehhee/",
  whatsapp: "https://wa.me/918606166091", // country code + number, no "+" or spaces
  github: "https://github.com/habeebu-rahman",
  portfolio: "https://habeeburahman.com",
};

const PROFILE = {
  name: "Habeebu Rahman",
  handle: "@its_habeeb_hehhee",
  tagline: "Developer & AI content creator. Everything I share, all in one place.",
  initials: "HR",
};
/* ───────────────────────────────────────────── */

const font = Bricolage_Grotesque({ subsets: ["latin"] });

const SHEET_URL = process.env.NEXT_PUBLIC_GOOGLE_SHEET_CSV_URL || "";
const REFRESH_INTERVAL = 30_000;

const svg = {
  viewBox: "0 0 24 24",
  width: 24,
  height: 24,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

const InstagramIcon = () => (
  <svg {...svg}>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <path d="M17.5 6.5h.01" />
  </svg>
);

const WhatsAppIcon = () => (
  <svg {...svg}>
    <path d="M3 21l1.65-4.95A9 9 0 1 1 8 19.35L3 21z" />
    <path d="M9 8.5c0 4 2.5 6.5 6.5 6.5l1-1.5-2.5-1-1 1c-1.2-.5-2-1.3-2.5-2.5l1-1-1-2.5L9 8.5z" />
  </svg>
);

const GitHubIcon = () => (
  <svg {...svg}>
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);


const socials = [
  { id: "instagram", label: "Instagram", hint: "Follow me", href: SOCIAL_LINKS.instagram, icon: <InstagramIcon /> },
  { id: "portfolio", label: "Portfolio", hint: "See my work", href: SOCIAL_LINKS.portfolio, icon: <Briefcase size={24} strokeWidth={1.8} aria-hidden /> },
  { id: "github", label: "GitHub", hint: "Check Repo", href: SOCIAL_LINKS.github, icon: <GitHubIcon />},
];

/* ── helpers ── */
function hueOf(text: string) {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) % 360;
  return h;
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function iconFor(category: string): ReactNode {
  const c = category.toLowerCase();
  if (/(video|youtube|watch|reel|latest|new)/.test(c)) return <Play size={22} />;
  if (/(resource|code|github|dev|project|tool)/.test(c)) return <Code2 size={22} />;
  if (/(community|social|follow|join|group)/.test(c)) return <Users size={22} />;
  return <Sparkles size={22} />;
}

export default function Home() {
  // When a sheet is configured, start empty rather than briefly showing demo links.
  const [links, setLinks] = useState<LinkItem[]>(SHEET_URL ? [] : demoLinks);
  const [loading, setLoading] = useState(Boolean(SHEET_URL));
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [sheetError, setSheetError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [showDock, setShowDock] = useState(false);
  const requestInFlight = useRef(false);
  const hasLoadedSuccessfully = useRef(false);
  const socialsRef = useRef<HTMLElement>(null);

  const refreshLinks = useCallback(async (manual = false) => {
    if (!SHEET_URL || requestInFlight.current) return;

    requestInFlight.current = true;
    if (manual) setRefreshing(true);
    else if (!hasLoadedSuccessfully.current) setLoading(true);

    let lastError: unknown = null;

    // Retry transient network/Google publishing errors up to 3 times.
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const url = new URL(SHEET_URL);
        url.searchParams.set("_linkdrop_refresh", String(Date.now()));

        const response = await fetch(url.toString(), {
          method: "GET",
          cache: "no-store",
          headers: {
            "Cache-Control": "no-cache, no-store, max-age=0",
            Pragma: "no-cache",
          },
        });

        if (!response.ok) {
          throw new Error(`Google Sheets returned HTTP ${response.status}`);
        }

        const csv = await response.text();
        const parsed = parseSheetCsv(csv);

        // A valid CSV with headers but no valid rows is still a successful response.
        if (!csv.trim()) {
          throw new Error("Google Sheets returned an empty response.");
        }

        setLinks(parsed);
        setSheetError("");
        setLastUpdated(new Date());
        hasLoadedSuccessfully.current = true;
        lastError = null;
        break;
      } catch (error) {
        lastError = error;
        if (attempt < 2) {
          await new Promise((resolve) => window.setTimeout(resolve, 800 * (attempt + 1)));
        }
      }
    }

    if (lastError) {
      const message = lastError instanceof Error ? lastError.message : "Unknown error";
      setSheetError(`Couldn't refresh links. ${message}`);
      // Keep the last successful data on screen instead of clearing the cards.
    }

    requestInFlight.current = false;
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    if (!SHEET_URL) return;

    void refreshLinks();
    const interval = window.setInterval(() => {
      void refreshLinks();
    }, REFRESH_INTERVAL);

    // Refresh when a visitor returns to the tab after it was in the background.
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void refreshLinks();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [refreshLinks]);

  // Show the floating social dock (mobile) once the hero socials scroll out of view.
  useEffect(() => {
    const el = socialsRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([entry]) => setShowDock(!entry.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const visibleLinks = useMemo(
    () => links.filter((item) => item.isVisible).reverse(),
    [links]
  );

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    visibleLinks.forEach((item) => counts.set(item.category, (counts.get(item.category) || 0) + 1));
    return [["All", visibleLinks.length] as const, ...Array.from(counts.entries())];
  }, [visibleLinks]);

  const filtered = visibleLinks.filter((item) => {
    const matchesCategory = activeCategory === "All" || item.category === activeCategory;
    const text = `${item.title} ${item.description} ${item.category}`.toLowerCase();
    return matchesCategory && text.includes(query.toLowerCase());
  });

  const updatedLabel = lastUpdated
    ? `Updated ${lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
    : "Waiting for first sync";

  return (
    <main className={`ld ${font.className}`}>
      <div className="ld-bg" aria-hidden />

      <div className="ld-wrap">
        <header className="ld-top">
          <span className="ld-brand">
            <span className="brand-mark"><Link2 size={18} strokeWidth={2.5} /></span>
            linkdrop
          </span>
          <span className="ld-live"><i /> Live</span>
        </header>

        {/* ───────── Hero ───────── */}
        <section className="ld-hero">
          <div className="ld-avatar" aria-hidden><span>{PROFILE.initials}</span></div>
          <h1>{PROFILE.name}</h1>
          <span className="ld-handle">{PROFILE.handle}</span>
          <p>{PROFILE.tagline}</p>

          <nav className="ld-socials" aria-label="Find me on" ref={socialsRef}>
            {socials.map((s) => (
              <a key={s.id} className={`ld-social ld-${s.id}`} href={s.href} target="_blank" rel="noopener noreferrer">
                <span className="ld-social-ico">{s.icon}</span>
                <strong>{s.label}</strong>
                <small>{s.hint}</small>
              </a>
            ))}
          </nav>
        </section>

        {/* ───────── Search + filters ───────── */}
        <div className="ld-toolbar">
          <div className="ld-search">
            <Search size={18} aria-hidden />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search links"
              aria-label="Search links"
              enterKeyHint="search"
            />
            {query && (
              <button onClick={() => setQuery("")} aria-label="Clear search"><X size={16} /></button>
            )}
          </div>

          <div className="ld-chips" role="group" aria-label="Filter by category">
            {categories.map(([category, count]) => (
              <button
                key={category}
                onClick={() => setActiveCategory(category)}
                aria-pressed={activeCategory === category}
              >
                {category}<em>{count}</em>
              </button>
            ))}
          </div>
        </div>

        <div className="ld-sync" aria-live="polite">
          <span className={sheetError ? "is-error" : ""}>
            {sheetError ? <AlertCircle size={14} /> : <CheckCircle2 size={14} />}
            {sheetError || (SHEET_URL ? updatedLabel : "Showing demo links")}
          </span>
          {SHEET_URL && (
            <button onClick={() => void refreshLinks(true)} disabled={refreshing || loading}>
              <RefreshCw size={14} className={refreshing ? "ld-spin" : ""} />
              {refreshing ? "Refreshing…" : "Refresh"}
            </button>
          )}
        </div>

        {/* ───────── Links ───────── */}
        <div className="ld-list">
          {loading && links.length === 0 &&
            [0, 1, 2].map((n) => <div className="ld-skel" key={n} aria-hidden />)}

          {filtered.map((item, index) => (
            <a
              className="ld-card"
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              key={`${item.title}-${item.url}-${index}`}
              style={{ "--h": hueOf(item.category), "--i": Math.min(index, 10) } as CSSProperties}
            >
              <span className="ld-ico">{iconFor(item.category)}</span>
              <div className="ld-body">
                <div className="ld-tags">
                  <span>{item.category}</span>
                  {item.badge && <b>{item.badge}</b>}
                </div>
                <h2>{item.title}</h2>
                <p>{item.description || "Open this link to explore more."}</p>
                <span className="ld-host">{hostOf(item.url)}</span>
              </div>
              <span className="ld-go"><ArrowUpRight size={20} /></span>
            </a>
          ))}

          {!loading && filtered.length === 0 && (
            <div className="ld-empty">
              <p>No links found. Try another search or category.</p>
              <button onClick={() => { setQuery(""); setActiveCategory("All"); }}>Clear filters</button>
            </div>
          )}
        </div>

        <footer className="ld-foot">© {new Date().getFullYear()} {PROFILE.name} · built with linkdrop</footer>
      </div>

      {/* Floating dock — mobile only, appears after scrolling past the hero */}
      <nav className={`ld-dock ${showDock ? "is-on" : ""}`} aria-label="Quick links" aria-hidden={!showDock}>
        {socials.map((s) => (
          <a
            key={s.id}
            className={`ld-dock-btn ld-${s.id}`}
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={s.label}
            tabIndex={showDock ? 0 : -1}
          >
            {s.icon}
          </a>
        ))}
      </nav>
    </main>
  );
}
