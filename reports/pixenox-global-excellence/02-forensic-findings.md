# 02 — Forensic Revalidation of December 1 Report & New Discoveries

**Revalidation Date:** December 20, 2026 (against live Dec 20 GSC API + live HTTP probes)

---

## 1. Revalidation of Every Major December 1 Finding

| Dec 1 Finding | Dec 20 Verified Reality | Status |
| :--- | :--- | :---: |
| **Post-Nov 24 impression surge & 12 new pages indexed** | **Confirmed & Accelerated.** Monthly impressions rose from `429` (Sept) → `2,069` (Nov) → `1,894` in first 19 days of Dec (on pace for `~3,090`). Unique queries jumped `+345%` (`74` → `329` in 28d). | **Sustained** |
| **67 / 86 sitemap URLs indexed (77.9%)** | **Improved to 71 / 86 (82.6%).** `Discovered - currently not indexed` dropped from `5` → **`0`**, and `URL is unknown to Google` dropped from `1` → **`0`**. | **Improved** |
| **All 6 unindexed `/engineering/[slug]/[cardSlug]` pages** | **100% (6 / 6) are now `Submitted and indexed`** (crawled Dec 1–16, `Breadcrumbs` rich result parsed). However, 9 of 13 capability pages still have `0` impressions in 28d due to weak internal links from `/engineering`. | **Resolved (Index) / Open (Links)** |
| **`/compare/ai-visibility-platforms` breakout** | **Exploded to `1,249` impressions in 28d (46.9% of site)**; `athena vs peec ai` jumped Pos `6.4` → **`3.5`**, `geo platforms` hit **Pos `3.4`**, `which u.s. companies...` hit **Pos `7.7`**. Still `0` clicks due to truncated title/meta + AI fan-out zero-click share + Page-2 ceiling on head terms. | **Breakout** |
| **`/products/engenox` Pos 1.5 for `engenox`** | **Confirmed** (`1` click, Pos `1.5` on `/products/engenox`; avg Pos `4.6` across page). | **Sustained** |
| **12 older blogs `Crawled - currently not indexed`** | **Now 14 blogs.** 12 of 14 still show Sept/Oct 2026 `lastCrawlTime` despite `sitemap.xml` being downloaded Dec 13. Root cause is NOT just pagination—it is finite crawl budget on a 7-month-old domain + low external/internal link equity into older posts. | **Partially Open** |
| **`/blog?page=3` index leak** | **Impressions dropped `11` → `0` in last 28d** after Dec 3 `noindex, follow` fix; Googlebot still holds Oct 31 cache until next recrawl. | **In Progress** |
| **Career duplicate `/careers/7f500218...`** | Still folded into `/careers/2830ebfb...` (`Alternate page with proper canonical tag`). Intentional low-priority item; no forced indexing needed. | **Low Priority** |

## 2. Critical New Discoveries (Dec 20 Forensic Evidence)

1. **Legacy `404` & `Soft 404` Entries in GSC Are Already Fixed in Production:** Live HTTP probing proved `/contact` (`211` imp), 4 retired `/engineering/*` routes (`52` imp), `/blog/-architecting-...` (`8` imp), `/careers/5` (`7` imp), and `/blog/why-business-analytics-dashboards...` (`67` imp) **all return clean single-hop `308` redirects** in production, and the 2 retired ad tutorials return **`410 Gone`**. Their GSC `404`/`Soft 404` flags reflect stale Oct 2026 crawls awaiting recrawl—NOT active code defects.
2. **USA `0.07%` CTR Root Cause Proven:** GSC query logs expose automated AI benchmark & persona-injected fan-out prompts (e.g., 120-word HR-director persona prompts and `"evaluate the ai visibility software ogm company peec..."`) inflating US Desktop impressions (`1,359` imp, `1` click) with zero human clicks, while human commercial head terms (`aeo geo software platform` Pos `19.2`, `perplexity citation trackers` Pos `18.1`) remain on Page 2.
3. **Active 3-Way Cannibalization on `real-time ai infrastructure visibility` (`262` imp):** Split between `/blog/real-time-ai-infrastructure-visibility-observability-guide` (Pos `2.1`), `/engineering/ai-systems/ai-infrastructure` (Pos `14.2`, surged to `196` imp in 28d), and `/engineering/ai-visibility` (Pos `31.9`).
4. **`/blog/engineering-production-grade-ai-systems-architecture-lessons-from-real-world-dep` Drop (`1,310` → `11` imp):** Verified **Indexed (`PASS`, crawled Dec 6)**—loss was a post-spike normalization + Pos `6.2` → `10.9` slide, NOT de-indexing.
5. **Pre-Existing ESLint 9 Config Defect:** `npm run lint` throws `TypeError: Converting circular structure to JSON` due to legacy `.eslintrc` compatibility with ESLint 9.39.4.
