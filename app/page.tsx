 "use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, ExternalLink, Link2, Search, Sparkles, Zap } from "lucide-react";
import { demoLinks, parseSheetCsv, type LinkItem } from "@/lib/sheets";

const SHEET_URL = process.env.NEXT_PUBLIC_GOOGLE_SHEET_CSV_URL || "";

function BrandMark() {
  return <div className="brand-mark"><Link2 size={20} strokeWidth={2.5} /></div>;
}

export default function Home() {
  const [links, setLinks] = useState<LinkItem[]>(demoLinks);
  const [loading, setLoading] = useState(Boolean(SHEET_URL));
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [sheetError, setSheetError] = useState(false);

  useEffect(() => {
    if (!SHEET_URL) return;
    let alive = true;
    const load = async () => {
      try {
        const response = await fetch(SHEET_URL, { cache: "no-store" });
        if (!response.ok) throw new Error("Sheet request failed");
        const csv = await response.text();
        const parsed = parseSheetCsv(csv);
        if (alive) {
          setLinks(parsed);
          setSheetError(false);
        }
      } catch {
        if (alive) setSheetError(true);
      } finally {
        if (alive) setLoading(false);
      }
    };
    load();
    const refresh = window.setInterval(load, 60_000);
    return () => { alive = false; window.clearInterval(refresh); };
  }, []);

  const visibleLinks = useMemo(() => links.filter((item) => item.isVisible).reverse(), [links]);
  const categories = useMemo(() => ["All", ...Array.from(new Set(visibleLinks.map((item) => item.category)))], [visibleLinks]);
  const filtered = visibleLinks.filter((item) => {
    const matchesCategory = activeCategory === "All" || item.category === activeCategory;
    const text = `${item.title} ${item.description} ${item.category}`.toLowerCase();
    return matchesCategory && text.includes(query.toLowerCase());
  });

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

        {loading && <div className="notice"><span className="loader" /> Syncing the latest links…</div>}
        {sheetError && <div className="notice notice-warn">Couldn’t reach the Google Sheet. Showing the last available demo content.</div>}

        <div className="link-grid">
          {filtered.map((item, index) => (
            <a className="link-card" href={item.url} target="_blank" rel="noopener noreferrer" key={`${item.title}-${index}`}>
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
              <p>Try another search or switch to a different category.</p>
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
