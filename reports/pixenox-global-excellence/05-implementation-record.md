# 05 — Implementation Record & Deployment Procedure

**Implementation Date:** December 20, 2026  
**Deployment Status:** Staged cleanly in local workspace (NOT pushed to production, per Section 14 authorization policy).

---

## 1. Exact Files Modified

| File | What Changed | Why It Changed (GSC Evidence) |
| :--- | :--- | :--- |
| [src/app/(public)/compare/ai-visibility-platforms/page.tsx](file:///e:/pixenox_main/pixenox-main/src/app/(public)/compare/ai-visibility-platforms/page.tsx) | Tightened `<title>` to 57 chars + `<meta description>` to 156 chars; added **Section 5: US & Global GEO Provider Landscape** clearly detailing US-HQ point trackers vs. Pixenox's India-HQ global engineering delivery model. | Page accounts for **46.9% (`1,249` imp)** of site impressions with `0` clicks; prior title/description truncated in SERPs and lacked explicit US/global delivery answer for `which u.s. companies provide geo...` (`87` imp, Pos `7.7`). |
| [src/app/(public)/engineering/page.tsx](file:///e:/pixenox_main/pixenox-main/src/app/(public)/engineering/page.tsx) | Added an SSR **Complete Engineering Capability Directory** below `<AllServicesInteractive />` linking all 3 pillars and all **13** `/engineering/[slug]/[cardSlug]` subpages in 1 click, plus links to `/compare/ai-visibility-platforms`, `/tools/ai-visibility-checker`, `/research/ai-visibility-benchmark-2026`, and `/work`. | 9 of 13 indexed capability subpages had `0` impressions in 28d; `/engineering` previously exposed only 66 SSR words and `0` direct sub-capability links. |
| [src/app/(public)/engineering/[slug]/[cardSlug]/page.tsx](file:///e:/pixenox_main/pixenox-main/src/app/(public)/engineering/[slug]/[cardSlug]/page.tsx) | Differentiated `CARD_SEO_OVERRIDES['ai-systems/ai-infrastructure']` to commercial service intent (`Production AI Infrastructure & Low-Latency LLM Serving`). | Resolved 3-way GSC cannibalization (`262` imp) between `ai-systems/ai-infrastructure` (Pos `14.2`) and the Pos `2.1` observability blog guide. |
| [src/lib/seo/capability-dossiers.ts](file:///e:/pixenox_main/pixenox-main/src/lib/seo/capability-dossiers.ts) | Added unique SSR Engineering Architecture Dossiers (3 layers, production failure modes, SLA metrics, FAQs wired to `FAQPage` JSON-LD, and related links) for `ai-systems/ai-infrastructure` and `ai-visibility/ai-citation-monitoring`. | `ai-systems/ai-infrastructure` surged to `196` impressions in 28d with only 363 words; `ai-citation-monitoring` had 310 words and lacked structured intent handoff to the Perplexity citation guide. |
| [src/app/(public)/blog/[slug]/page.tsx](file:///e:/pixenox_main/pixenox-main/src/app/(public)/blog/[slug]/page.tsx) | Added canonical topic-cluster cross-links from `real-time-ai-infrastructure-visibility-observability-guide` (Pos `2.1`) and GEO/AEO articles directly into high-value unindexed blogs (`from-fragmented-tools...`, `beyond-etl...`, `technical-seo-for-ai-search...`, `ai-visibility-why-traditional-seo...`) and `ai-systems/ai-infrastructure`. | Concentrates internal crawl & PageRank from your highest-crawled pages directly into the top unindexed blog cohort and commercial service pages. |

---

## 2. Rollback & Deployment Procedure

- **Rollback Safety:** All 5 changes are purely additive/metadata updates in Next.js App Router files—zero database mutations, zero redirect modifications, zero breaking route changes. Instant rollback via `git checkout -- src/`.
- **Deployment Steps (When You Authorize):**
  1. Review diff: `git diff src/`
  2. Commit & push:
     ```powershell
     git add 'src/app/(public)/compare/ai-visibility-platforms/page.tsx' 'src/app/(public)/engineering/page.tsx' 'src/app/(public)/engineering/[slug]/[cardSlug]/page.tsx' 'src/lib/seo/capability-dossiers.ts' 'src/app/(public)/blog/[slug]/page.tsx' 'reports/pixenox-global-excellence/'
     git commit -m "feat(global-excellence): optimize compare CTR & US/global positioning, add /engineering 13-capability SSR directory, resolve ai-infrastructure cannibalization & expand blog cluster links"
     git -c http.sslBackend=openssl push origin main
     ```
  3. After Vercel build completes (~60s), trigger `POST https://www.pixenox.com/api/indexnow` with `{ "all": true }`.
