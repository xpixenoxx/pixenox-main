'use client';

/**
 * ProductsSection — Pixenox Homepage
 * Domingo-style full-bleed horizontal wipe transition
 * Giant masked editorial wordmark · Right-side accordion specs
 * Bottom strip product switcher · SSR-visible partnerships ledger
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

import './ProductsSection.css';
import UnoolVisual from './UnoolVisual';

/* ─────────────────────────────────────────────
   Types
───────────────────────────────────────────── */
interface AccordionItem {
  id: number;
  label: string;
  content: React.ReactNode;
}

/* ─────────────────────────────────────────────
   Accordion data
───────────────────────────────────────────── */
const engenoxItems: AccordionItem[] = [
  {
    id: 0,
    label: 'Key Capabilities',
    content: (
      <ul className="px2-acc-features">
        <li>Automated Technical &amp; SSR crawl checks — catch indexability gaps before they cost rankings</li>
        <li>Schema.org @graph entity governance — ensure Knowledge Graph coherence across every page</li>
        <li>Answer-First Content &amp; Social SEO Ops — optimise for LLM citation and voice answer surfaces</li>
        <li>Multi-engine AI citation telemetry — track brand mentions inside ChatGPT, Perplexity, and Gemini</li>
      </ul>
    ),
  },
  {
    id: 1,
    label: 'Who It\'s For',
    content: (
      <p>
        Enterprise marketing teams and digital-first brands that need a unified control plane for GEO, AEO,
        and AI-era search performance — without stitching together a dozen point tools. Ideal for organisations
        managing 50+ page entities with structured content requirements.
      </p>
    ),
  },
  {
    id: 2,
    label: 'Platform Status',
    content: (
      <>
        <p>
          Engenox is in active client deployment across Pixenox-managed accounts. It is not a SaaS product —
          it operates as a managed operating system inside your existing tech stack.
        </p>
        <p>
          <Link href="/contact/pixy" className="px2-acc-link">
            Request a demo ↗
          </Link>{' '}
          to see it running against your domain.
        </p>
      </>
    ),
  },
];

const unoolItems: AccordionItem[] = [
  {
    id: 0,
    label: 'Edge Runtime & Topology',
    content: (
      <ul className="px2-acc-features">
        <li>
          <strong>Workers Compute:</strong> Next.js 15 compiled via Vinext (<code>vinext/server/fetch-handler</code>) on Cloudflare Workers with <code>nodejs_compat</code> and Smart Placement.
        </li>
        <li>
          <strong>Storage &amp; State:</strong> Cloudflare <code>UNOOL_EDGE_KV</code> cache, R2 object buckets (<code>AVATARS_BUCKET</code>, <code>POST_MEDIA_BUCKET</code> via S3 presigner), and Supabase PostgreSQL with Row-Level Security.
        </li>
        <li>
          <strong>Event &amp; AI Bus:</strong> Upstash QStash v2 async workers paired with Upstash Redis rate limiting and multi-provider routing (Anthropic, OpenAI, Groq, Workers AI).
        </li>
      </ul>
    ),
  },
  {
    id: 1,
    label: 'Security & Reliability Primitives',
    content: (
      <ul className="px2-acc-features">
        <li>
          <strong>OAuth Vault:</strong> AES-256-GCM (12-byte IV) with PBKDF2-derived keys pre-cached per isolate to stay under Cloudflare&apos;s ~10ms CPU budget.
        </li>
        <li>
          <strong>Anti-Bot &amp; Queue Integrity:</strong> Dual-key QStash HMAC verification (300s clock tolerance), Poisson-distributed jitter (λ=45s, [25s, 120s]), and idempotent arc scheduling.
        </li>
        <li>
          <strong>Deterministic AI Gates:</strong> Quality &amp; Stop Gate (0–100 score, cliché filter, allowed-facts grounding) plus 1.1.1.1 DoH TXT/CNAME verification for custom domains.
        </li>
      </ul>
    ),
  },
  {
    id: 2,
    label: 'Live Deployment & Capabilities',
    content: (
      <>
        <p>
          Running in production at{' '}
          <a href="https://unool.co" target="_blank" rel="noopener noreferrer" className="px2-acc-link">
            unool.co
          </a>{' '}
          with 26 platform adapters, burst-debounced DM/comment automation, edge profile routing, and coalesced <code>signalEngine</code> telemetry.
        </p>
        <p>Available for creators or deployable by Pixenox Solutions as a white-label multi-tenant architecture.</p>
      </>
    ),
  },
];

/* ─────────────────────────────────────────────
   Sub-component: Accordion
───────────────────────────────────────────── */
function Accordion({ items }: { items: AccordionItem[] }) {
  const [openId, setOpenId] = useState<number | null>(null);
  const prefersReduced = useReducedMotion();

  const toggle = useCallback(
    (id: number) => setOpenId((prev) => (prev === id ? null : id)),
    [],
  );

  return (
    <div className="px2-accordion">
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id} className="px2-acc-item">
            <button
              type="button"
              className={`px2-acc-trigger${isOpen ? ' is-open' : ''}`}
              onClick={() => toggle(item.id)}
              aria-expanded={isOpen}
            >
              {item.label}
              <span className="px2-acc-icon" aria-hidden="true">
                +
              </span>
            </button>

            {/* SSR-safe: always in DOM, hidden via max-height */}
            <div
              className="px2-acc-body-wrap"
              style={{
                maxHeight: isOpen ? '600px' : '0px',
                opacity: isOpen ? 1 : 0,
                transition: prefersReduced
                  ? 'none'
                  : 'max-height 0.45s cubic-bezier(0.16,1,0.3,1), opacity 0.35s ease',
              }}
              aria-hidden={!isOpen}
            >
              <div className="px2-acc-body">{item.content}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ─────────────────────────────────────────────
   Engenox visual: abstract OS orb
───────────────────────────────────────────── */
function EngenoxOrb() {
  const prefersReduced = useReducedMotion();
  return (
    <div className="px2-visual-orb" style={prefersReduced ? { animation: 'none' } : undefined}>
      <div className="px2-visual-orb__core" />
      <div className="px2-visual-orb__ring" />
      <div className="px2-visual-orb__ring" />
      <span className="px2-visual-orb__label">
        SYS·ENX·01
        <br />
        Entity OS
      </span>
    </div>
  );
}

/* UnoolGraph removed — replaced by UnoolVisual component */

/* ─────────────────────────────────────────────
   Slide variants (Framer Motion)
───────────────────────────────────────────── */
const slideVariants = {
  enter: {
    clipPath: 'inset(0 100% 0 0)',
  },
  active: {
    clipPath: 'inset(0 0% 0 0)',
    transition: { duration: 0.75, ease: [0.16, 1, 0.3, 1] as const },
  },
  exit: {
    clipPath: 'inset(0 0 0 100%)',
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const },
  },
};

const slideVariantsReduced = {
  enter: { opacity: 0 },
  active: { opacity: 1, transition: { duration: 0.35 } },
  exit: { opacity: 0, transition: { duration: 0.25 } },
};

/* ─────────────────────────────────────────────
   Main component
───────────────────────────────────────────── */
export default function ProductsSection() {
  const [activeSlide, setActiveSlide] = useState<0 | 1>(0);
  const [isPaused, setIsPaused]       = useState(false);
  const [switcherKey, setSwitcherKey] = useState(0);
  const timerRef   = useRef<ReturnType<typeof setInterval> | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const pausedRef  = useRef(false); // ref mirror — readable inside interval without stale closure
  const prefersReduced = useReducedMotion();

  /* Start the 6-second interval; skips ticks while paused */
  const startTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      if (pausedRef.current) return;
      setActiveSlide((prev) => (prev === 0 ? 1 : 0));
      setSwitcherKey((k) => k + 1);
    }, 6000);
  }, []);

  /* Boot on mount */
  useEffect(() => {
    startTimer();
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [startTimer]);

  /* Single IntersectionObserver — resumes when section scrolls out of view */
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting && pausedRef.current) {
          pausedRef.current = false;
          setIsPaused(false);
          setSwitcherKey((k) => k + 1);
          startTimer();
        }
      },
      { threshold: 0.05 }, // triggers once >95 % of section has left viewport
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [startTimer]);

  /* Manual switcher click — pause until scroll-away */
  const handleSwitch = useCallback((idx: 0 | 1) => {
    setActiveSlide(idx);
    setSwitcherKey((k) => k + 1);
    pausedRef.current = true;
    setIsPaused(true);
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  const variants = prefersReduced ? slideVariantsReduced : slideVariants;

  return (
    <section ref={sectionRef} className="px2-products" aria-label="Proprietary Platforms Built by Pixenox">

      {/* ── Top label strip ── */}
      <div className="px2-products__label" aria-hidden="true">
        <span className="px2-products__label-line" />
        Proprietary Platforms · Built by Pixenox
      </div>

      {/* ════════════════════════════════════════
          SLIDE STAGE
      ════════════════════════════════════════ */}
      <div className="px2-stage-wrapper">
        <AnimatePresence initial={false} mode="sync">
          {/* ── ENGENOX SLIDE ── */}
          {activeSlide === 0 && (
            <motion.div
              key="engenox"
              className="px2-slide px2-slide--engenox is-active"
              variants={variants}
              initial="enter"
              animate="active"
              exit="exit"
            >
              {/* Background fill */}
              <div className="px2-slide__bg" aria-hidden="true" />

              {/* LEFT: Hero area */}
              <div className="px2-hero-area">
                {/* Giant masked wordmark */}
                <div className="px2-wordmark-wrap" aria-hidden="true">
                  <span className="px2-wordmark">ENGENOX</span>
                </div>

                {/* Top row: index + pill */}
                <div className="px2-hero-top">
                  <span className="px2-product-index" aria-label="Product 01">01</span>
                  <div className="px2-product-sys-pill">
                    <span className="px2-pill-dot" aria-hidden="true" />
                    SEO · GEO · AEO Operating System
                  </div>
                </div>

                {/* Centre visual */}
                <div className="px2-hero-visual" aria-hidden="true">
                  <EngenoxOrb />
                </div>

                {/* Bottom: name, description, CTAs */}
                <div className="px2-hero-bottom">
                  <h2 className="px2-hero-title">
                    Engenox <em>by Pixenox</em>
                  </h2>
                  <p className="px2-hero-desc">
                    A unified autonomous operating system for technical SEO, Generative Engine
                    Optimization (GEO), and Answer Engine Optimization (AEO). Provide your domain
                    and entity context once — Engenox orchestrates crawl audits, Knowledge Graph
                    schema governance, structured publishing workflows, and multi-engine AI citation
                    telemetry from one control plane.
                  </p>
                  <div className="px2-hero-ctas">
                    <Link href="/products/engenox" className="px2-cta-primary">
                      Explore Engenox OS
                      <span className="px2-cta-primary__orb" aria-hidden="true">
                        <ArrowUpRight size={16} />
                      </span>
                    </Link>
                    <Link href="/contact/pixy" className="px2-cta-ghost">
                      Request Demo
                    </Link>
                  </div>
                </div>
              </div>

              {/* RIGHT: Accordion specs panel */}
              <aside className="px2-specs-panel" aria-label="Engenox specifications">
                <div className="px2-specs-header">
                  <span className="px2-specs-eyebrow">SYS-ENX-01 · Specifications</span>
                  <p className="px2-specs-title">
                    Platform capabilities,<br />use cases &amp; status
                  </p>
                </div>
                <Accordion items={engenoxItems} />
              </aside>
            </motion.div>
          )}

          {/* ── UNOOL SLIDE ── */}
          {activeSlide === 1 && (
            <motion.div
              key="unool"
              className="px2-slide px2-slide--unool is-active"
              variants={variants}
              initial="enter"
              animate="active"
              exit="exit"
            >
              {/* Background fill */}
              <div className="px2-slide__bg" aria-hidden="true" />

              {/* LEFT: hero area — UnoolVisual owns the full inner layout */}
              <div className="px2-hero-area px2-hero-area--unool">

                {/* Top row: 02 index */}
                <div className="px2-hero-top" style={{ position: 'relative', zIndex: 20 }}>
                  <span className="px2-product-index" aria-label="Product 02">02</span>
                </div>

                {/* UnoolVisual: green nav + red text + orange anim + blue platforms */}
                <UnoolVisual />

                {/* CTA buttons — always SSR-visible */}
                <div className="px2-hero-bottom px2-hero-bottom--unool" style={{ position: 'relative', zIndex: 30 }}>
                  <div className="px2-hero-ctas">
                    <a
                      href="https://unool.co"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px2-cta-primary"
                    >
                      Visit unool.co
                      <span className="px2-cta-primary__orb" aria-hidden="true">
                        <ArrowUpRight size={16} />
                      </span>
                    </a>
                    <Link href="/contact/pixy" className="px2-cta-ghost">
                      Contact Pixenox
                    </Link>
                  </div>
                </div>
              </div>

              {/* RIGHT: Accordion specs panel */}
              <aside className="px2-specs-panel" aria-label="Unool specifications">
                <div className="px2-specs-header">
                  <span className="px2-specs-eyebrow">SYS-UNL-02 · Architecture</span>
                  <p className="px2-specs-title">
                    Edge topology,<br />security &amp; telemetry
                  </p>
                </div>
                <Accordion items={unoolItems} />
              </aside>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ════════════════════════════════════════
          BOTTOM SWITCHER STRIP
      ════════════════════════════════════════ */}
      <div className="px2-switcher" role="tablist" aria-label="Product switcher">
        <button
          type="button"
          role="tab"
          aria-selected={activeSlide === 0}
          className={`px2-switcher-btn${activeSlide === 0 ? ' is-active' : ''}${isPaused && activeSlide === 0 ? ' is-paused' : ''}`}
          onClick={() => handleSwitch(0)}
          key={activeSlide === 0 && !isPaused ? `engenox-active-${switcherKey}` : 'engenox-inactive'}
        >
          <span className="px2-switcher-num" aria-hidden="true">01</span>
          <span className="px2-switcher-info">
            <span className="px2-switcher-name">Engenox</span>
            <span className="px2-switcher-tag">SEO · GEO · AEO OS</span>
          </span>
          {isPaused && activeSlide === 0 && (
            <span className="px2-switcher-paused" aria-label="Auto-advance paused" title="Scroll away to resume">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                <rect x="2" y="2" width="3" height="8" rx="1" /><rect x="7" y="2" width="3" height="8" rx="1" />
              </svg>
            </span>
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeSlide === 1}
          className={`px2-switcher-btn${activeSlide === 1 ? ' is-active' : ''}${isPaused && activeSlide === 1 ? ' is-paused' : ''}`}
          onClick={() => handleSwitch(1)}
          key={activeSlide === 1 && !isPaused ? `unool-active-${switcherKey}` : 'unool-inactive'}
        >
          <span className="px2-switcher-num" aria-hidden="true">02</span>
          <span className="px2-switcher-info">
            <span className="px2-switcher-name">Unool</span>
            <span className="px2-switcher-tag">Live · unool.co</span>
          </span>
          {isPaused && activeSlide === 1 && (
            <span className="px2-switcher-paused" aria-label="Auto-advance paused" title="Scroll away to resume">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                <rect x="2" y="2" width="3" height="8" rx="1" /><rect x="7" y="2" width="3" height="8" rx="1" />
              </svg>
            </span>
          )}
        </button>
      </div>

      {/* ════════════════════════════════════════
          PARTNERSHIPS LEDGER
          Always SSR-visible for crawlers & JSON-LD
      ════════════════════════════════════════ */}
      <div className="px2-partnerships">
        <div className="px2-partnerships__inner">

          {/* Label column */}
          <div className="px2-partnerships__label">
            <span className="px2-partnerships__label-text">
              Built With &amp;<br />
              Operated By
            </span>
          </div>

          {/* PTR-01: Flowtaris */}
          <div className="px2-partner-cell">
            <div>
              <div className="px2-partner-cell__meta">
                <span className="px2-partner-cell__code">PTR-01</span>
                <span className="px2-partner-cell__role">Infrastructure &amp; Hosting Partner</span>
              </div>
              <h3 className="px2-partner-cell__name">Flowtaris</h3>
            </div>
            <p className="px2-partner-cell__desc">
              Edge infrastructure, hosting, and operational delivery partner for Pixenox
              platforms. Flowtaris powers the speed, reliability, and global reach of
              everything Pixenox builds.
            </p>
            <div className="px2-partner-cell__links">
              {(['flowtaris.com', 'flowtaris.co', 'flowtaris.ai'] as const).map((domain) => (
                <a
                  key={domain}
                  href={`https://${domain}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px2-domain-pill"
                >
                  <ArrowUpRight size={10} aria-hidden="true" />
                  {domain}
                </a>
              ))}
            </div>
          </div>

          {/* PTR-02: Deynold Danny */}
          <div className="px2-partner-cell">
            <div>
              <div className="px2-partner-cell__meta">
                <span className="px2-partner-cell__code">PTR-02</span>
                <span className="px2-partner-cell__role">Creative &amp; Brand Strategist</span>
              </div>
              <h3 className="px2-partner-cell__name">Deynold Danny</h3>
            </div>
            <p className="px2-partner-cell__desc">
              Creative direction, brand strategy, and visual identity for Pixenox products
              and client campaigns. Deynold brings the brand language that makes Pixenox
              platforms immediately recognisable.
            </p>
            <div className="px2-partner-cell__links">
              {(['Brand Strategy', 'Creative Direction', 'Visual Identity'] as const).map(
                (tag) => (
                  <span key={tag} className="px2-scope-tag">
                    {tag}
                  </span>
                ),
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
