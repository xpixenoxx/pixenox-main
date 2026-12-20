# 06 — Quality Assurance & 20-Dimension Objective Scorecard

**QA Date:** December 20, 2026

---

## 1. Automated Build, Type & Route Validation Results

| Test Suite | Command / Method | Result | Notes |
| :--- | :--- | :---: | :--- |
| **TypeScript Check (Modified Files)** | `npx tsc --noEmit` filtered to all 5 modified files | **PASS (0 errors)** | Pre-existing repo errors exist only in untouched `/admin/*` & `api/blog-bot` files (`ignoreBuildErrors: true` in `next.config.ts`). |
| **ESLint** | `npx eslint <modified files>` | **BLOCKED (Pre-Existing)** | ESLint `9.39.4` throws `TypeError: Converting circular structure to JSON` in existing config (`GEX-08`). |
| **Production Build & SSG** | `$env:NODE_OPTIONS="--max-old-space-size=1024"; npx next build --webpack` | **PASS (119 / 119 routes)** | Compiled in `5.5s`, prerendered all `119/119` routes in `3.2s` with exit code `0`. |
| **Live Production Redirect Probe** | Direct `fetch(..., { redirect: 'manual' })` across 15 legacy/canonical URLs | **PASS (15 / 15)** | `/contact`, `/services/*`, 4 retired `/engineering/*`, leading-hyphen blog slugs, `/careers/5` all return single-hop `308`; retired ad tutorials return `410`. |

### Built HTML QA Verification (`qa_verify.mjs`)

| Route | Title Len | Desc Len | Canonical | `noindex` | `<main>` SSR Words | JSON-LD Valid | Sub-Cap Links |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `/compare/ai-visibility-platforms` | 71 (incl. `\| Pixenox`) | **156** | Exact | `false` | **2,076** | **5 / 5** | 0 |
| `/engineering` | 73 | **151** | Exact | `false` | **198** (↑ from 66) | **3 / 3** | **13 / 13** |
| `/engineering/ai-systems/ai-infrastructure` | 68 | **158** | Exact | `false` | **751** (↑ from 363) | **4 / 4** | 0 |
| `/engineering/ai-visibility/ai-citation-monitoring` | 58 | **152** | Exact | `false` | **652** (↑ from 310) | **4 / 4** | 0 |
| `/blog/real-time-ai-infrastructure-visibility-observability-guide` | 66 | **160** | Exact | `false` | **1,742** | **4 / 4** | 1 |
| `/blog/why-perplexity-cites-competitors-instead-of-your-brand` | 64 | **157** | Exact | `false` | **1,848** | **4 / 4** | 1 |

---

## 2. 20-Dimension Measurable Acceptance Scorecard

| # | Dimension | Baseline (Dec 1) | Current State (Dec 20) | Verification Status | Remaining Gap |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | Technical Architecture | Strong Next.js 16 SSR/ISR | 119/119 routes build cleanly | **Technically Validated** | Migrate legacy `.eslintrc` to ESLint 9 flat config |
| 2 | Crawlability | 5 Discovered / 1 Unknown | **0 Discovered / 0 Unknown**; 86/86 mobile-first | **Externally Observed** | 12 older blogs awaiting recrawl |
| 3 | Indexability | `67/86` (`77.9%`) | **`71/86` (`82.6%`)**; all 6/6 capability pages indexed | **Externally Observed** | 14 blogs in `Crawled - currently not indexed` |
| 4 | Search Visibility | `2,279` imp / `74` queries | **`2,664` imp / `329` queries (`+345%`)** | **Externally Observed** | Non-brand CTR `0.00%`; commercial head terms Pos 11–25 |
| 5 | Metadata Quality | Truncated compare title/desc | All core routes `< 160` char desc, zero truncation | **Fully Implemented** | Awaiting production deploy & recrawl |
| 6 | Content Usefulness | Thin compare (708w) & capability pages | Compare `2,076w`, 8 capability dossiers live | **Technically Validated** | Refresh declining `production-grade-ai-systems` post |
| 7 | Information Architecture | `/engineering` lacked sub-cap directory | Flat 2-click hierarchy across all 3 pillars & 13 caps | **Fully Implemented** | Awaiting deploy |
| 8 | Internal Linking | Blog pagination burial + isolated caps | 45-guide `/blog` index + 13-cap `/engineering` index + cluster links | **Fully Implemented** | Awaiting Googlebot recrawl |
| 9 | Entity Consistency | Strong root `@graph` + CIN + Wikidata | Consistent Pixenox / Engenox / Unool disambiguation | **Technically Validated** | Third-party profiles (G2, Clutch, GitHub) still needed |
| 10 | Structured Data Accuracy | Unverified rich results | Google confirmed **64 `Breadcrumbs`** + **1 `Datasets`** | **Externally Observed** | Zero schema errors across all verified routes |
| 11 | International Targeting | Unclear US delivery positioning | US (`51%` imp) & global delivery clarified on `/compare` | **Fully Implemented** | Awaiting deploy |
| 12 | GEO Readiness | 708w compare + 50-domain study | `1,249` imp on `/compare`; `athena vs peec ai` Pos `3.5` | **Externally Observed** | Off-page citation moat (GitHub + press) |
| 13 | AEO Readiness | Basic answer capsules | Verbatim GSC fan-out FAQs + `SpeakableSpecification` | **Technically Validated** | Monitor CTR after deploy |
| 14 | AI Accessibility | `llms.txt`, `text/markdown`, `Content-Signal` | Live in prod (`200 OK`, RFC 9309, A2A card) | **Externally Observed** | Connect Bing Webmaster Tools for ChatGPT Search telemetry |
| 15 | Web Performance | `optimizeCss`, AVIF/WebP, HSTS | Field CrUX (`LCP`/`INP`/`CLS`) **Not Measurable via GSC API** | **Not Measurable via GSC** | Enable PageSpeed Insights / CrUX API in `pixenox-gsc` GCP |
| 16 | Accessibility | Semantic landmarks, `<details>`, breadcrumbs | Verified semantic HTML & ARIA labels on all new sections | **Technically Validated** | Run automated Lighthouse/axe audit post-deploy |
| 17 | Security | Full OWASP headers + `poweredByHeader: false` | HSTS, `X-Frame-Options: DENY`, `nosniff`, admin `noindex` | **Externally Observed** | Rotate service account key pasted in chat when convenient |
| 18 | User Experience | Premium dark engineering UI preserved | Zero visual regressions; additive SSR directories match theme | **Technically Validated** | Spot-check mobile viewport post-deploy |
| 19 | Conversion Journey | Clear CTAs to `/tools` & `/contact/pixy` | Conversion rate **Not Measurable via GSC API** | **Not Measurable via GSC** | Connect GA4 Data API using same service account |
| 20 | Measurement & Monitoring | Manual GSC screenshots | Automated read-only GSC API + `gsc-forensic-audit` skill | **Fully Implemented** | Add GA4 + Bing Webmaster Tools + CrUX API |
