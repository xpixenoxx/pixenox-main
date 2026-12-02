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
    label: 'The Problem We Tackled',
    content: (
      <p>
        Modern growth teams were juggling disconnected SEO plugins, broken dynamic page renders, and guesswork around how AI search tools like ChatGPT and Perplexity actually cite their brand.
      </p>
    ),
  },
  {
    id: 1,
    label: 'How Engenox Solves It',
    content: (
      <ul className="px2-acc-features">
        <li>
          <strong>Always-On Visibility Checks:</strong> Catches indexing, rendering, and canonical issues before they quietly hurt organic traffic.
        </li>
        <li>
          <strong>Clear Brand Knowledge Graph:</strong> Keeps your company entities, services, and structured markup consistent across every route.
        </li>
        <li>
          <strong>Answer-Ready Content:</strong> Structures pages and claims so search engines and AI assistants extract accurate answers.
        </li>
        <li>
          <strong>AI Citation Tracking:</strong> Shows how and where your brand is referenced across ChatGPT, Perplexity, and Gemini.
        </li>
      </ul>
    ),
  },
  {
    id: 2,
    label: 'How Clients Use It',
    content: (
      <>
        <p>
          Built for teams managing 50+ structured pages, Engenox runs directly inside Pixenox-managed client engagements rather than adding another disconnected dashboard.
        </p>
        <p>
          <Link href="/contact/pixy" className="px2-acc-link">
            Book a walkthrough ↗
          </Link>{' '}
          to see it run against your domain.
        </p>
      </>
    ),
  },
];

const unoolItems: AccordionItem[] = [
  {
    id: 0,
    label: 'The Problem We Saw',
    content: (
      <ul className="px2-acc-features">
        <li>
          <strong>Fragmented Publishing:</strong> Teams were rewriting the same post five ways and resizing media manually for every social platform.
        </li>
        <li>
          <strong>Robotic Automation:</strong> Rigid top-of-the-hour blasts and canned DM auto-replies felt unnatural and hurt audience trust.
        </li>
        <li>
          <strong>Scattered Growth Tools:</strong> Creators paid separately for scheduling, link-in-bio pages, inbox triage, and analytics that never connected.
        </li>
      </ul>
    ),
  },
  {
    id: 1,
    label: 'How We Tackled It',
    content: (
      <ul className="px2-acc-features">
        <li>
          <strong>One Composer, Every Format:</strong> Write once and Unool automatically tailors copy, carousels, and media limits to fit each channel.
        </li>
        <li>
          <strong>Human-First Pacing &amp; Replies:</strong> Releases stagger across natural windows, while inbox automation groups rapid DMs and checks replies against your brand facts.
        </li>
        <li>
          <strong>Owned Domain &amp; Clear Signals:</strong> Creators launch custom-domain link hubs with built-in lead routing and unified performance insights.
        </li>
      </ul>
    ),
  },
  {
    id: 2,
    label: 'Live Product & Outcome',
    content: (
      <>
        <p>
          Live in production at{' '}
          <a href="https://unool.co" target="_blank" rel="noopener noreferrer" className="px2-acc-link">
            unool.co
          </a>{' '}
          supporting 26 social and creator channels in one calm workspace.
        </p>
        <p>
          Designed, built, and operated end-to-end by Pixenox Solutions—proof of how we take messy workflows from concept to a polished product.{' '}
          <Link href="/contact/pixy" className="px2-acc-link">
            Talk to our team ↗
          </Link>
        </p>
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
                maxHeight: isOpen ? '1000px' : '0px',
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
  const [isPaused, setIsPaused] = useState(false);
  const [switcherKey, setSwitcherKey] = useState(0);
  const [isCompact, setIsCompact] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const pausedRef = useRef(false); // ref mirror — readable inside interval without stale closure
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1024px)');
    const sync = () => setIsCompact(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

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

  const variants = prefersReduced || isCompact ? slideVariantsReduced : slideVariants;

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
        <AnimatePresence initial={false} mode={isCompact ? 'wait' : 'sync'}>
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
                    Teams used to rely on manual SEO audits and guesswork to get cited by AI search.
                    We built Engenox to unify search visibility, structured brand entities, answer-ready
                    publishing, and AI citation tracking inside one automated layer.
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

              {/* RIGHT: Accordion story panel */}
              <aside className="px2-specs-panel" aria-label="Engenox story and approach">
                <div className="px2-specs-header">
                  <span className="px2-specs-eyebrow">Product Story · Built by Pixenox</span>
                  <p className="px2-specs-title">
                    The challenge &amp;<br />how we tackled it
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
                  <div className="px2-product-sys-pill px2-product-sys-pill--mobile-only">
                    <span className="px2-pill-dot px2-pill-dot--green" aria-hidden="true" />
                    Live · unool.co
                  </div>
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

              {/* RIGHT: Accordion story panel */}
              <aside className="px2-specs-panel" aria-label="Unool story and approach">
                <div className="px2-specs-header">
                  <span className="px2-specs-eyebrow">Product Story · Live at unool.co</span>
                  <p className="px2-specs-title">
                    The challenge &amp;<br />how we tackled it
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
    </section>
  );
}
