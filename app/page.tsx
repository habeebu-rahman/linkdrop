 "use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  ExternalLink,
  Link2,
  Search,
  Sparkles,
  Zap,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { demoLinks, parseSheetCsv, type LinkItem } from "@/lib/sheets";

const SHEET_URL = process.env.NEXT_PUBLIC_GOOGLE_SHEET_CSV_URL || "";
const REFRESH_INTERVAL = 30_000;

function BrandMark() {
  return <div className="brand-mark"><Link2 size={20} strokeWidth={2.5} /></div>;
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
  const requestInFlight = useRef(false);
  const hasLoadedSuccessfully = useRef(false);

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
            "Pragma": "no-cache",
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

  const visibleLinks = useMemo(
    () => links.filter((item) => item.isVisible).reverse(),
    [links]
  );

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(visibleLinks.map((item) => item.category)))],
    [visibleLinks]
  );

  const filtered = visibleLinks.filter((item) => {
    const matchesCategory = activeCategory === "All" || item.category === activeCategory;
    const text = `${item.title} ${item.description} ${item.category}`.toLowerCase();
    return matchesCategory && text.includes(query.toLowerCase());
  });

  const updatedLabel = lastUpdated
    ? `Updated ${lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
    : "Waiting for first sync";

  return (
    <main className="page-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="topbar">
        <a className="brand" href="#" aria-label="Linkdrop home">
          <BrandMark />
          <span>linkdrop<span className="brand-dot">.</span></span>
        </a>
        <div className="top-pill"><span className="pulse-dot" /> Curated links, live</div>
      </header>

      <section className="hero">
        <div className="eyebrow"><Sparkles size={14} /> YOUR LITTLE CORNER OF THE INTERNET</div>
        <h1>The right links.<br /><span>Right on time.</span></h1>
        <p className="hero-copy">Everything I’m sharing, all in one place.<br className="desktop-break" /> Find what you need and jump right in.</p>
        <div className="hero-meta">
          <div className="meta-avatar"><Zap size={16} fill="currentColor" /></div>
          <span>Hand-picked and updated regularly</span>
          <span className="meta-separator">·</span>
          <span>{visibleLinks.length} live {visibleLinks.length === 1 ? "link" : "links"}</span>
        </div>
      </section>

      <section className="content-wrap">
        <div className="section-heading">
          <div>
            <div className="section-kicker">THE LINK COLLECTION</div>
            <h2>Explore what’s live <span className="heading-spark">✳</span></h2>
          </div>
          <div className="live-indicator"><span className="pulse-dot" /> LIVE NOW</div>
        </div>

        <div className="toolbar">
          <div className="search-box">
            <Search size={17} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search links..." aria-label="Search links" />
            {query && <button className="clear-search" onClick={() => setQuery("")} aria-label="Clear search">×</button>}
          </div>
          <div className="category-list" aria-label="Filter by category">
            {categories.map((category) => (
              <button key={category} onClick={() => setActiveCategory(category)} className={`category-chip ${activeCategory === category ? "selected" : ""}`}>{category}</button>
            ))}
          </div>
        </div>

        <div className="sync-row" aria-live="polite">
          <span className="sync-status">
            {sheetError ? <AlertCircle size={14} /> : <CheckCircle2 size={14} />}
            {sheetError || updatedLabel}
          </span>
          {SHEET_URL && (
            <button
              className="refresh-button"
              onClick={() => void refreshLinks(true)}
              disabled={refreshing || loading}
              aria-label="Refresh links"
            >
              <RefreshCw size={14} className={refreshing ? "refresh-spinning" : ""} />
              {refreshing ? "Refreshing…" : "Refresh links"}
            </button>
          )}
        </div>

        {loading && <div className="notice"><span className="loader" /> Syncing the latest links…</div>}

        <div className="link-grid">
          {filtered.map((item, index) => (
            <a className="link-card" href={item.url} target="_blank" rel="noopener noreferrer" key={`${item.title}-${item.url}-${index}`}>
              <div className="card-topline">
                <span className="category-label">{item.category}</span>
                {item.badge && <span className="new-badge">{item.badge}</span>}
              </div>
              <h3>{item.title}</h3>
              <p>{item.description || "Open this link to explore more."}</p>
              <div className="card-footer">
                <span className="visit-label">Open link <ArrowUpRight size={15} /></span>
                <span className="external-icon"><ExternalLink size={15} /></span>
              </div>
            </a>
          ))}
          {!loading && filtered.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon"><Search size={21} /></div>
              <h3>No links found</h3>
              <p>Click refresh links multiple time or try another search or switch to a different category.</p>
              <button onClick={() => { setQuery(""); setActiveCategory("All"); }}>Clear filters</button>
            </div>
          )}
        </div>
      </section>

      <footer className="footer">
        <div className="footer-brand"><BrandMark /><span>linkdrop<span className="brand-dot">.</span></span></div>
        <p>One place for everything worth opening.</p>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} · Made to make finding things easier</span><span className="footer-status"><span className="pulse-dot" /> Updated from the source</span></div>
      </footer>
    </main>
  );
}
