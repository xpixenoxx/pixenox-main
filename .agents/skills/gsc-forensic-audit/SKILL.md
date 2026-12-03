---
name: gsc-forensic-audit
description: Run a live, zero-fluff Google Search Console API forensic audit for pixenox.com—pulling 28-day and post-deploy Search Analytics, detecting keyword cannibalization, auditing all sitemap.xml URLs via the GSC URL Inspection API, and measuring live SSR word counts.
---

# Google Search Console Forensic Audit Skill (`pixenox.com`)

Use this skill whenever the user asks to check live Google Search Console performance, diagnose unindexed pages, detect keyword cannibalization, or track ranking lift after a deployment.

## Security Rules (Mandatory)
- **NEVER** commit, copy, or store any Google Cloud service account `.json` key inside the Git repository.
- Always read the key path from the user's local machine (default: `C:\Users\heman\Downloads\pixenox-gsc-d2982a0e2c06.json` or `process.env.GSC_KEY_PATH`).
- Use read-only scope: `https://www.googleapis.com/auth/webmasters.readonly`.

## Audit Workflow

1. **Authenticate via RS256 JWT (Zero Dependencies — Built-in Node `crypto` + `fetch`):**
   - Sign a JWT using `client_email` and `private_key` from the local service account JSON.
   - Exchange at `https://oauth2.googleapis.com/token` for a bearer token.
   - Verify access against `GET https://www.googleapis.com/webmasters/v3/sites` (`sc-domain:pixenox.com`).

2. **Pull Live Search Analytics (`POST /webmasters/v3/sites/sc-domain%3Apixenox.com/searchAnalytics/query`):**
   - Always pass `"dataState": "all"` to include fresh unfinalized data.
   - Query these 5 slices:
     1. `dimensions: ["date"]` (last 28 days — trajectory of clicks, impressions, avg position).
     2. `dimensions: ["query"]` (last 28 days & last 7 days — spot breakout AI Search fan-out queries & Pos 2–20 striking-distance opportunities).
     3. `dimensions: ["page"]` (last 28 days & last 7 days — verify commercial/tool/blog landing pages).
     4. `dimensions: ["query", "page"]` (group by query to flag any query hitting 2+ canonical URLs = cannibalization).
     5. `dimensions: ["country"]` and `["device"]` (track USA vs. India demand and CTR gap).

3. **Run 100% Live Sitemap URL Inspection + SSR Word-Count Parity:**
   - Fetch `https://www.pixenox.com/sitemap.xml` and extract every `<loc>`.
   - In batches of 5 concurrently, call:
     - `POST https://searchconsole.googleapis.com/v1/urlInspection/index:inspect` (`inspectionUrl`, `siteUrl: "sc-domain:pixenox.com"`).
     - Live `fetch(url)` (without JS execution) to measure `<main>` SSR word count, `<title>`, and HTTP status.
   - Flag every URL where:
     - `coverageState !== "Submitted and indexed"`
     - `lastCrawlTime` is older than the most recent content expansion (stale `lastmod` trap)
     - SSR main word count `< 600` words on a commercial or capability page
     - `googleCanonical !== url`

4. **Output Format:**
   - Lead with exact delta numbers (Clicks, Impressions, Indexation Rate `X / Y`, Top Geo Market).
   - Separate **Expected/Healthy** items (e.g., `http://` and non-`www` 308 redirects) from **Real Bottlenecks**.
   - Map every finding to a concrete code, sitemap, or content fix with zero generic SEO advice.
