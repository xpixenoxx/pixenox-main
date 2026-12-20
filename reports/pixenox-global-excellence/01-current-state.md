# 01 — Current State & Baseline Architecture Inventory

**Assessment Date:** December 20, 2026  
**Organization:** PIXENOX SOLUTIONS PRIVATE LIMITED (CIN: `U62091AP2026PTC125091`)  
**Canonical Origin:** `https://www.pixenox.com`

---

## 1. Repository & Technical Stack Baseline

| Layer | Verified Implementation |
| :--- | :--- |
| **Framework** | Next.js `16.2.2` (App Router), React `19.2.4`, TypeScript `5`, Tailwind CSS `4` |
| **Rendering Strategy** | Hybrid SSG/ISR (`revalidate = 3600` on public routes, `revalidate = 300` on `/blog`, dynamic on `/careers/[id]`, `/api/*`, `/admin/*`) |
| **Database & CMS** | **Supabase** (`@supabase/supabase-js` `2.101.1`, `@supabase/ssr` `0.10.0`, project `hylycwrnfqghmewamqzu`) using cookie-free public SSR client (`src/lib/supabase/public.ts`). *No Neon database is configured.* |
| **Hosting & Edge** | Vercel (`Server: Vercel`, `X-Vercel-Cache: PRERENDER/HIT/STALE`, `optimizeCss: true`, AVIF/WebP image optimization) |
| **Edge Middleware** | `middleware.ts`: `308` redirect on malformed `/$` / `/%24`, `410 Gone` on retired ad tutorials (`/blog/google-ads-for-beginners`, `/blog/meta-ads-complete-guide`), `Accept: text/markdown` & `.md` twin rewrite to `/api/md/[[...slug]]`, `Content-Signal` + `Link` alternate headers |
| **Redirects & Headers** | `next.config.ts`: single-hop `308` apex→`www`, `/contact`→`/contact/pixy`, `/services/*`→`/engineering/*`, retired `/engineering/*`→canonical pillars, leading-hyphen blog slugs→clean slugs, `/careers/1..5`→`/careers`; HSTS (`2y` preload), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `X-Robots-Tag: noindex` on `/admin/*` and font binaries |
| **Structured Data** | Root Schema.org `@graph` in `src/app/layout.tsx` (`Organization`, `WebSite`, `Person` founders, `SoftwareApplication` Engenox, Wikidata `sameAs`), plus route-level `TechArticle`, `Dataset`, `ItemList`, `FAQPage`, `WebApplication`, `Service`, `JobPosting`, `BreadcrumbList`, `CollectionPage` |
| **Git Baseline (Pre-Session)** | Branch `main`, HEAD `a988dbf` (Dec 3 GSC-driven upgrade). Pre-existing untracked report folder `audit-reports/gsc-intelligence-2026-12-20/` preserved. |

## 2. Connected Tool Capabilities & Limitations

| Source | Status | Scope / Limitation |
| :--- | :---: | :--- |
| **Google Search Console API** | **Connected (Read-Only)** | Service account `pixenox-gsc-reader@pixenox-gsc.iam.gserviceaccount.com` (`siteFullUser` on `sc-domain:pixenox.com`). Provides Search Analytics (`2026-05-22` → `2026-12-19`), Sitemaps, and URL Inspection (118 URLs inspected). *Does NOT expose CrUX Core Web Vitals, Crawl Stats, or Manual Actions.* |
| **Live Production HTTP** | **Verified** | Direct `fetch()` probing of status codes, redirect chains, headers, and SSR HTML. |
| **Neon / Supabase MCP** | **Not Connected** | Neon is not used by this project; Supabase MCP requires user sign-in (read-only public Supabase client used during local Next.js build). |

## 3. Search Console Baseline (`sc-domain:pixenox.com`)

- **Full Historical Window (`2026-05-22` → `2026-12-19`, Web):** `224` clicks, `7,435` impressions, `3.01%` CTR, avg position `11.95` (`547` unique queries, `104` unique pages, `621` query+page pairs; zero API truncation).
- **Last 28 Days (`2026-11-22` → `2026-12-19`, Web):** `39` clicks, `2,664` impressions (`+16.9%` vs prior 28d), `1.46%` CTR, avg position `14.6` (`329` unique queries, `+345%` vs prior 28d).
- **Complete URL Inventory:** `86` canonical sitemap URLs (`71` indexed = `82.6%`, `14` `Crawled - currently not indexed`, `1` career canonical fold) + `29` non-sitemap search-active historical URLs + `3` canonical test variants (`118` total URLs audited via URL Inspection API).
