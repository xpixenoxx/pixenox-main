export interface CapabilityDossier {
  eyebrow: string;
  heading: string;
  executiveSummary: string;
  architectureLayers: Array<{ title: string; detail: string }>;
  failureModes: Array<{ symptom: string; rootCause: string; engineeringFix: string }>;
  metrics: Array<{ label: string; target: string; rationale: string }>;
  faqs: Array<{ q: string; a: string }>;
  relatedLinks: Array<{ href: string; label: string }>;
}

export const CAPABILITY_DOSSIERS: Record<string, CapabilityDossier> = {
  'ai-visibility/geo-and-answer-engine-optimization': {
    eyebrow: 'GEO & AEO Systems Architecture',
    heading: 'Engineering Deterministic Visibility Across ChatGPT Search, Perplexity & Google AI Overviews',
    executiveSummary:
      'Generative Engine Optimization (GEO) and Answer Engine Optimization (AEO) are infrastructure disciplines, not keyword-stuffing exercises. Modern answer engines retrieve passages via JS-blind HTTP fetchers, evaluate entity consensus against knowledge graphs, and synthesize responses from multi-branch query fan-outs. Pixenox engineers the full technical stack—from edge crawler governance and SSR answer capsules to Wikidata-linked Schema.org @graph graphs and IndexNow synchronization—so your domain becomes the primary ground-truth citation.',
    architectureLayers: [
      {
        title: '1. Edge Crawler & RFC 9309 Bot Governance Layer',
        detail:
          'Separates live search-grounding crawlers (OAI-SearchBot, PerplexityBot, Claude-SearchBot, Googlebot) from model-training bots (GPTBot, Google-Extended) using deterministic robots.txt longest-path rules, WAF allowlisting, and zero-challenge HTTP 200 delivery.',
      },
      {
        title: '2. Zero-Hydration SSR & Answer Capsule Layer',
        detail:
          'Guarantees that every commercial, comparison, and technical page ships complete semantic HTML on first byte—paired with concise 40–70 word answer capsules, structured comparison tables, and SpeakableSpecification selectors that RAG chunkers extract without hallucinating context.',
      },
      {
        title: '3. Persistent Entity Graph & Markdown Transport Layer',
        detail:
          'Wires Organization, Founder, SoftwareApplication, TechArticle, and Dataset nodes through persistent @id anchors linked to Wikidata QIDs, while serving Accept: text/markdown content negotiation and /llms.txt v2 maps for autonomous coding and research agents.',
      },
    ],
    failureModes: [
      {
        symptom: 'Perplexity and ChatGPT cite competitors despite strong Google Page-1 rankings.',
        rootCause: 'WAF 403 interstitials or accidental robots.txt disallow rules block OAI-SearchBot and PerplexityBot, or client-side React hydration hides core prose.',
        engineeringFix: 'Audit raw HTTP responses without JS execution, allowlist search-grounding user agents, and enforce full SSR rendering with sub-300ms edge TTFB.',
      },
      {
        symptom: 'LLMs conflate your brand name with an unrelated company or outdated description.',
        rootCause: 'Disconnected page-level JSON-LD snippets without persistent @id references, missing Wikidata/corporate registry sameAs links, and inconsistent entity boilerplate.',
        engineeringFix: 'Deploy a unified root Schema.org @graph anchored to legal corporate identity and reinforce consistent entity phrasing across GitHub, press, and documentation.',
      },
      {
        symptom: 'High Google Search Console impressions on conversational queries with near-zero clicks.',
        rootCause: 'AI Search fan-out queries retrieve your URL as a candidate (Positions 3–12), but the page lacks an explicit H2/table answering the exact sub-question.',
        engineeringFix: 'Map GSC conversational long-tail queries directly to dedicated SSR answer sections, structured tables, and FAQPage schema.',
      },
    ],
    metrics: [
      { label: 'SSR Text Completeness', target: '100% First-Byte Parity', rationale: 'JS-blind AI bots extract identical prose, tables, and headings as hydrated browsers.' },
      { label: 'IndexNow Sync Latency', target: '< 60 Seconds Post-Deploy', rationale: 'Notifies Bing and ChatGPT Search pipelines immediately when flagship pages update.' },
      { label: 'Entity Graph Integrity', target: '0 Disconnected @id Nodes', rationale: 'Eliminates brand-name collisions across Google Knowledge Graph and LLM RAG stores.' },
    ],
    faqs: [
      {
        q: 'How is GEO and AEO engineering different from traditional technical SEO?',
        a: 'Traditional technical SEO optimizes for Googlebot crawlability and 10-blue-link SERP rankings. GEO/AEO extends that foundation to JS-blind AI retrieval bots (OAI-SearchBot, PerplexityBot, Claude-SearchBot), query fan-out sub-question coverage, Markdown content negotiation, and entity-level corroboration so LLMs cite your URL as a verified source.',
      },
      {
        q: 'How long does it take to see measurable lift after fixing GEO crawl and schema bottlenecks?',
        a: 'Google Search Console impressions on conversational and fan-out queries typically lift within 3 to 10 days after sitemap lastmod and SSR fixes deploy, while Page-1 position consolidation and sustained Perplexity/ChatGPT citation share compound over 30 to 90 days as third-party corroboration grows.',
      },
      {
        q: 'Can we test our current domain before engaging Pixenox for GEO engineering?',
        a: 'Yes. Run your production domain through our free live 20-signal AI Visibility & GEO Readiness Checker at /tools/ai-visibility-checker to inspect RFC 9309 bot rules, SSR word depth, JSON-LD @graph coverage, and 2026 agent protocols in under 5 seconds.',
      },
    ],
    relatedLinks: [
      { href: '/compare/ai-visibility-platforms', label: 'AI Visibility Platforms Compared (2026 Buyer Guide)' },
      { href: '/tools/ai-visibility-checker', label: 'Run Free 20-Signal AI Visibility Checker' },
      { href: '/research/ai-visibility-benchmark-2026', label: '2026 50-Domain AI Visibility Benchmark Study' },
      { href: '/products/engenox', label: 'Explore Engenox Autonomous GEO/AEO OS' },
    ],
  },

  'ai-visibility/llm-content-architecture': {
    eyebrow: 'RAG-Ready Content Engineering',
    heading: 'Structuring Web Content for Clean LLM Chunking, Retrieval & Grounded Synthesis',
    executiveSummary:
      'Large Language Models do not read webpages linearly like human visitors; retrieval-augmented generation (RAG) pipelines strip DOM chrome, slice documents into semantic chunks, score passages against vector and lexical queries, and discard ambiguous marketing copy. Pixenox builds LLM Content Architecture that turns your documentation, buyer guides, and engineering pages into deterministic, high-density knowledge blocks that answer engines can quote verbatim without distortion.',
    architectureLayers: [
      {
        title: '1. Semantic Chunk & Heading Hierarchy Design',
        detail:
          'Aligns H1/H2/H3 boundaries with single-intent buyer and engineering questions so every 150–300 word section stands alone as a self-contained retrieval unit with explicit entity nouns instead of ambiguous pronouns.',
      },
      {
        title: '2. Structured Tables, Definitions & Empirical Data Blocks',
        detail:
          'Replaces vague narrative paragraphs with semantic HTML tables, explicit numeric benchmarks, architecture matrices, and machine-readable CSV/JSON datasets that synthesis models prioritize for factual grounding.',
      },
      {
        title: '3. Dual-Surface HTML + Markdown Content Negotiation',
        detail:
          'Serves identical canonical knowledge over both SSR HTML for browsers/Googlebot and clean Accept: text/markdown (.md) endpoints with X-Markdown-Tokens headers for autonomous research agents and coding assistants.',
      },
    ],
    failureModes: [
      {
        symptom: 'Long-form blog posts get crawled by Google but remain stuck in "Crawled - currently not indexed".',
        rootCause: 'Generic narrative padding with low information gain, buried deep behind multi-page blog pagination with stale sitemap lastmod timestamps.',
        engineeringFix: 'Inject original empirical data or engineering specs, flatten internal linking via a Topic Directory, and enforce accurate updated_at sitemap timestamps.',
      },
      {
        symptom: 'AI assistants misquote pricing, product boundaries, or architectural capabilities.',
        rootCause: 'Key facts are locked inside SVG diagrams, interactive carousels, or unlabelled marketing cards instead of clean SSR tables and definition lists.',
        engineeringFix: 'Pair visual UI components with semantic SSR summary tables and explicit Answer Capsules.',
      },
    ],
    metrics: [
      { label: 'Passage Self-Containment', target: 'Zero Orphan Pronoun Chunks', rationale: 'Each H2 block remains factually complete even when retrieved in isolation by RAG pipelines.' },
      { label: 'Token Efficiency (.md Twin)', target: '70–85% Fewer Noise Tokens', rationale: 'Clean Markdown twins strip navigation/footer boilerplate for LLM agents.' },
      { label: 'Crawl Depth', target: '≤ 2 Clicks From Root', rationale: 'Ensures rapid Googlebot and AI crawler discovery across all research hubs.' },
    ],
    faqs: [
      {
        q: 'Why do structured HTML tables improve AI search citations?',
        a: 'Tables encode explicit entity-attribute-value relationships (such as platform vs. pricing model or crawler vs. function) in a compact, unambiguous format that both Google AI Overviews and Perplexity extraction pipelines can verify and synthesize with low hallucination risk.',
      },
      {
        q: 'Does LLM content architecture hurt human readability or visual design?',
        a: 'No—when engineered properly, concise executive summaries, scannable comparison tables, and clear question-driven headings improve human comprehension and B2B conversion rates at the exact same time.',
      },
      {
        q: 'How does Pixenox prevent keyword cannibalization across large technical content libraries?',
        a: 'We map every target query cluster to a single canonical flagship URL, audit live Google Search Console query+page pairs for internal collisions, and wire explicit contextual anchor links from supporting articles back to the primary authority page.',
      },
    ],
    relatedLinks: [
      { href: '/blog/llmstxt-explained-the-emerging-standard-for-ai-crawler-access-and-when-your-site', label: 'llms.txt Explained: When Your Site Needs It' },
      { href: '/glossary', label: 'Enterprise AI, GEO & AEO Engineering Glossary' },
      { href: '/tools/ai-visibility-checker', label: 'Audit Your Site SSR & Markdown Readiness' },
    ],
  },

  'ai-systems/autonomous-ai': {
    eyebrow: 'Governed Multi-Agent Engineering',
    heading: 'Production Autonomous AI Agents Built With Deterministic Guardrails & Auditability',
    executiveSummary:
      'Demo-grade AI agents fail in enterprise production because unconstrained tool loops drift, hallucinate parameters, exhaust token budgets, and execute irreversible side effects without human accountability. Pixenox engineers governed autonomous AI systems constrained by typed JSON schemas, role-based access control (RBAC), idempotent tool execution, human-in-the-loop (HITL) approval gates, and full OpenTelemetry execution traces.',
    architectureLayers: [
      {
        title: '1. Typed Orchestration & State-Machine Control Plane',
        detail:
          'Replaces unbounded prompt loops with explicit state graphs, strict Zod/JSON-Schema tool contracts, bounded retry policies, and deterministic fallback paths when model confidence drops below threshold.',
      },
      {
        title: '2. Least-Privilege Tool Sandbox & RBAC Enforcement',
        detail:
          'Every agent tool call inherits the invoking user or service identity, enforcing read/write scopes, rate limits, idempotency keys, and policy-engine validation before touching ERP, CRM, or production databases.',
      },
      {
        title: '3. Real-Time Observability, Evals & Escalation Layer',
        detail:
          'Logs every prompt, retrieved context chunk, tool call, latency span, and token cost into an auditable ledger—paired with automated regression evals and seamless human escalation for high-impact actions.',
      },
    ],
    failureModes: [
      {
        symptom: 'Agent workflows succeed on happy-path demos but silently corrupt records or stall on edge cases.',
        rootCause: 'Unvalidated LLM outputs passed directly to mutating APIs without idempotency keys or schema verification.',
        engineeringFix: 'Enforce strict schema validation, dry-run diff previews, and transactional idempotency on every state-mutating tool.',
      },
      {
        symptom: 'Unpredictable inference spend and P99 latency spikes under concurrent enterprise load.',
        rootCause: 'Single oversized frontier model handling trivial routing, classification, and extraction tasks.',
        engineeringFix: 'Implement tiered model routing—fast deterministic code or compact models for routing/extraction, reserving reasoning models for complex synthesis.',
      },
    ],
    metrics: [
      { label: 'Tool-Call Schema Validity', target: '99.9%+ Enforced', rationale: 'Strict typed boundaries prevent malformed payloads from reaching downstream systems.' },
      { label: 'Audit Trace Coverage', target: '100% Action Provenance', rationale: 'Every automated decision links back to input state, policy check, and model version.' },
      { label: 'Escalation Precision', target: 'Zero Unapproved High-Risk Writes', rationale: 'Financial, legal, or destructive actions require explicit HITL sign-off.' },
    ],
    faqs: [
      {
        q: 'How do you govern AI agents operating inside an enterprise engineering organization?',
        a: 'Governance is enforced at the infrastructure layer—not via prompt instructions alone. We combine RBAC-scoped tool credentials, deterministic policy gates before state mutations, versioned prompt/model registries, and immutable audit trails for every run.',
      },
      {
        q: 'Should autonomous AI agents run on open-weight models or proprietary APIs?',
        a: 'Production systems typically blend both: proprietary frontier models for complex multi-step planning where data residency permits, and self-hosted open-weight models for high-volume classification, extraction, and regulated PII workflows.',
      },
      {
        q: 'How does Pixenox prevent infinite agent loops and runaway API costs?',
        a: 'Every workflow enforces hard step ceilings, per-run token budgets, circuit breakers on repeated tool errors, and deterministic state-machine transitions.',
      },
    ],
    relatedLinks: [
      { href: '/blog/how-to-govern-ai-models-inside-engineering-organizations', label: 'How to Govern AI Models Inside Engineering Organizations' },
      { href: '/blog/engineering-production-grade-ai-systems-architecture-lessons-from-real-world-dep', label: 'Engineering Production-Grade AI Systems' },
      { href: '/engineering/ai-systems', label: 'Explore AI Systems Engineering Pillar' },
    ],
  },

  'ai-systems/decision-intelligence': {
    eyebrow: 'Causal & Operational Decision Systems',
    heading: 'Moving Beyond Static Dashboards to Explainable, Real-Time Decision Intelligence',
    executiveSummary:
      'Traditional business intelligence tells executives what happened last week; Decision Intelligence unifies live operational telemetry, governed semantic metrics, causal modeling, and automated action triggers so teams make faster, auditable decisions under uncertainty. Pixenox designs Decision Intelligence engines that pair probabilistic forecasts with deterministic business rules and clear human-readable explanations.',
    architectureLayers: [
      {
        title: '1. Real-Time Operational Context & Event Ingestion',
        detail:
          'Streams live signals from ERP, billing, logistics, and product telemetry via Change Data Capture (CDC) and event queues so recommendations reflect current system state rather than stale overnight batches.',
      },
      {
        title: '2. Hybrid Forecasting, Optimization & Rule Engine',
        detail:
          'Combines statistical/ML forecasting with deterministic constraint solvers and policy thresholds—ensuring every recommendation respects inventory, risk, compliance, and margin boundaries.',
      },
      {
        title: '3. Explainability & Closed-Loop Outcome Tracking',
        detail:
          'Surfaces exact contributing factors, confidence intervals, and counterfactual trade-offs for every recommendation, then feeds actual outcomes back into model calibration.',
      },
    ],
    failureModes: [
      {
        symptom: 'Operations teams ignore AI recommendations and revert to manual spreadsheets.',
        rootCause: 'Black-box scores with no traceable explanation, conflicting KPI definitions across departments, or recommendations delivered outside existing workflows.',
        engineeringFix: 'Anchor every model to a single governed semantic metric layer and embed explainable recommendations directly inside operational tools.',
      },
      {
        symptom: 'Silent model drift degrades forecast accuracy after seasonal or pricing shifts.',
        rootCause: 'No automated outcome feedback loop or distribution-shift alerting in production.',
        engineeringFix: 'Instrument continuous accuracy backtesting, feature-drift monitors, and automated fallback rules.',
      },
    ],
    metrics: [
      { label: 'Decision Freshness', target: 'Sub-Minute Event State', rationale: 'Replaces 24-hour batch lag with live operational telemetry.' },
      { label: 'Metric Consistency', target: '100% Semantic Layer Parity', rationale: 'Eliminates conflicting revenue, risk, or SLA numbers across teams.' },
      { label: 'Explainability Coverage', target: 'Full Factor Attribution', rationale: 'Operators see exactly why an action was recommended before approving it.' },
    ],
    faqs: [
      {
        q: 'How is Decision Intelligence different from traditional Business Intelligence (BI)?',
        a: 'Traditional BI aggregates historical data into passive charts that humans must manually interpret and act on. Decision Intelligence models trade-offs, simulates outcomes under constraints, explains the recommended action, and integrates directly into operational workflows.',
      },
      {
        q: 'Do we need to replace our entire data warehouse before deploying Decision Intelligence?',
        a: 'No. Pixenox overlays a governed semantic layer and event-driven context pipeline directly on top of your existing Postgres, Snowflake, BigQuery, or ERP systems, delivering high-ROI operational decisions without a multi-year rip-and-replace.',
      },
      {
        q: 'How do you verify that automated recommendations actually improve business outcomes?',
        a: 'We instrument holdout baselines, shadow-mode validation prior to rollout, and closed-loop outcome attribution comparing recommended vs. manual decisions.',
      },
    ],
    relatedLinks: [
      { href: '/blog/decision-intelligence-is-replacing-traditional-business-intelligence', label: 'Why Decision Intelligence Is Replacing Traditional BI' },
      { href: '/blog/the-semantic-layer-is-becoming-enterprise-infrastructure', label: 'The Semantic Layer as Enterprise Infrastructure' },
      { href: '/work/autonomous-credit-engine', label: 'Case Study: Autonomous Credit Decision Engine' },
    ],
  },

  'enterprise-intelligence-engineering/data-platform-engineering': {
    eyebrow: 'Modern Data Infrastructure & CDC',
    heading: 'Consolidating Fragile ETL Scripts Into Governed, Low-TCO Enterprise Data Platforms',
    executiveSummary:
      'Enterprise engineering teams routinely lose 30–50% of their velocity maintaining brittle point-to-point cron scripts, duplicate API connectors, and undocumented schema drifts. Pixenox architects unified Data Platforms built on Change Data Capture (CDC), versioned data contracts, incremental lakehouse pipelines, and automated lineage observability—cutting long-term integration maintenance costs while delivering AI-ready data.',
    architectureLayers: [
      {
        title: '1. Log-Based CDC & Idempotent Ingestion Layer',
        detail:
          'Captures row-level database mutations with minimal source load, eliminating full-table polling, missed deletes, and midnight batch windows across transactional systems.',
      },
      {
        title: '2. Schema Contracts, Quality Gates & Medallion Modeling',
        detail:
          'Enforces automated schema-evolution checks, null/uniqueness assertions, and clean bronze-silver-gold transformations so upstream API changes fail loudly in quarantine instead of silently poisoning executive reports.',
      },
      {
        title: '3. Cost-Governed Storage, Lineage & AI Serving Layer',
        detail:
          'Unifies analytical warehouse tables, vector embeddings, and low-latency operational feature stores under one RBAC and lineage plane with strict compute-cost guardrails.',
      },
    ],
    failureModes: [
      {
        symptom: 'Integration maintenance costs escalate exponentially every time a new SaaS tool or ERP module is added.',
        rootCause: 'N×N point-to-point webhooks and custom glue scripts with no canonical event bus or schema registry.',
        engineeringFix: 'Converge onto an event-driven hub-and-spoke ingestion backbone with versioned data contracts.',
      },
      {
        symptom: 'Finance, sales, and engineering report three different figures for the same operational metric.',
        rootCause: 'Business logic duplicated inside BI SQL queries, spreadsheets, and application microservices.',
        engineeringFix: 'Centralize canonical transformations and metric definitions inside version-controlled models tested in CI.',
      },
    ],
    metrics: [
      { label: 'Pipeline Recovery', target: 'Deterministic Idempotent Replays', rationale: 'Failed jobs re-run cleanly without duplicate rows or manual cleanup.' },
      { label: 'Schema Drift Detection', target: 'Pre-Production CI Alerts', rationale: 'Blocks breaking upstream column changes before downstream dashboards fail.' },
      { label: 'Integration TCO', target: 'Linear vs. Quadratic Scaling', rationale: 'New connectors attach to one canonical contract instead of every consumer.' },
    ],
    faqs: [
      {
        q: 'What are the hidden maintenance costs of enterprise data integration approaches?',
        a: 'Beyond connector licensing, the largest hidden costs are silent schema drift breakages, non-idempotent retry bugs requiring manual backfill, duplicated transformation logic across teams, and senior engineering hours spent firefighting overnight batch failures.',
      },
      {
        q: 'When should an enterprise choose CDC over scheduled batch ETL?',
        a: 'Choose log-based CDC whenever operational systems, AI agents, or customer-facing analytics require sub-minute freshness, reliable delete tracking, or reduced read load on production OLTP databases.',
      },
      {
        q: 'How does Pixenox prepare existing enterprise data platforms for AI and RAG workloads?',
        a: 'We add incremental document/entity indexing, access-control-aware metadata tagging, and freshness SLAs directly onto your governed data pipelines so LLM agents only retrieve verified, permission-scoped context.',
      },
    ],
    relatedLinks: [
      { href: '/blog/enterprise-integration-hidden-maintenance-costs-guide', label: 'Enterprise Integration Hidden Maintenance Costs Guide' },
      { href: '/blog/building-a-data-infrastructure-that-doesnt-break-at-scale', label: 'Building Data Infrastructure That Does Not Break at Scale' },
      { href: '/engineering/enterprise-intelligence-engineering', label: 'Explore Enterprise Intelligence Engineering' },
    ],
  },

  'enterprise-intelligence-engineering/business-intelligence-systems': {
    eyebrow: 'Governed Semantic Layer & Executive BI',
    heading: 'Enterprise Business Intelligence Systems Built for Multi-Entity Truth & AI Agents',
    executiveSummary:
      'Legacy BI deployments collapse under dashboard sprawl: hundreds of orphaned charts, inconsistent SQL definitions, slow query warehouses, and zero connection to operational AI systems. Pixenox engineers modern Enterprise BI Systems anchored by a single governed semantic layer—delivering sub-second multi-entity financial and operational visibility for executives while exposing the exact same verified KPI definitions to enterprise AI assistants.',
    architectureLayers: [
      {
        title: '1. Governed Semantic Metric Layer',
        detail:
          'Defines revenue, gross margin, churn, inventory turn, and SLA metrics once in version-controlled code so BI dashboards, board exports, and natural-language AI queries always return identical numbers.',
      },
      {
        title: '2. Multi-Entity & Row-Level Security (RLS) Access Plane',
        detail:
          'Enforces tenant, subsidiary, regional, and role-based data isolation at query time—enabling secure cross-entity rollups for leadership alongside scoped operational views for business units.',
      },
      {
        title: '3. Automated Anomaly Alerts & Conversational BI Surface',
        detail:
          'Pairs high-speed executive dashboards with automated threshold/variance alerts and governed natural-language querying backed strictly by approved semantic metrics.',
      },
    ],
    failureModes: [
      {
        symptom: 'Executives spend the first 20 minutes of board meetings debating whose spreadsheet numbers are right.',
        rootCause: 'Metric formulas hardcoded inside individual BI workbooks instead of a centralized semantic layer.',
        engineeringFix: 'Migrate all core KPIs into version-controlled semantic models with automated reconciliation tests.',
      },
      {
        symptom: 'BI dashboards take 15–45 seconds to load and drive runaway warehouse compute bills.',
        rootCause: 'Unpartitioned raw-table scans triggered on every dashboard filter click.',
        engineeringFix: 'Implement pre-aggregated materializations, partition pruning, and query-caching tiers aligned to actual executive access patterns.',
      },
    ],
    metrics: [
      { label: 'KPI Reconciliation', target: '100% Single-Source Truth', rationale: 'Dashboards, APIs, and AI queries resolve against one governed metric definition.' },
      { label: 'Dashboard P95 Load', target: '< 1.5 Seconds', rationale: 'Pre-aggregated semantic marts eliminate full-table warehouse scans.' },
      { label: 'Access Governance', target: 'Enforced Row-Level Security', rationale: 'Multi-entity rollups and regional views respect strict RBAC boundaries.' },
    ],
    faqs: [
      {
        q: 'Why do enterprise BI systems need a semantic layer in the AI era?',
        a: 'Without a governed semantic layer, connecting an LLM or natural-language BI assistant directly to raw SQL tables leads to hallucinated joins and contradictory KPI definitions. A semantic layer restricts both humans and AI agents to verified, audited metric calculations.',
      },
      {
        q: 'Can Pixenox modernize our BI stack without forcing teams off familiar reporting workflows?',
        a: 'Yes. Because the semantic layer sits below the presentation tier, executive web apps, SQL tools, and automated alerts all consume the same governed metrics cleanly.',
      },
      {
        q: 'How does Pixenox handle multi-entity and multi-currency enterprise reporting?',
        a: 'We model canonical FX rate tables, intercompany elimination rules, and entity hierarchy dimensions directly in the warehouse transformation layer so consolidated views remain auditable down to the transaction level.',
      },
    ],
    relatedLinks: [
      { href: '/blog/enterprise-business-intelligence-systems-after-the-dashboard-era', label: 'Enterprise BI Systems After the Dashboard Era' },
      { href: '/blog/the-semantic-layer-is-becoming-enterprise-infrastructure', label: 'The Semantic Layer as Enterprise Infrastructure' },
      { href: '/blog/from-fragmented-tools-to-unified-platforms-the-case-for-convergence', label: 'From Fragmented Tools to Unified Platforms' },
    ],
  },

  'ai-systems/ai-infrastructure': {
    eyebrow: 'Production AI Serving & Model Gateways',
    heading: 'Engineering Low-Latency, Fault-Tolerant AI Infrastructure for Enterprise Workloads',
    executiveSummary:
      'Moving an AI prototype into production fails when teams treat model APIs as drop-in microservices. Production AI infrastructure requires deterministic model routing, multi-provider failover, hybrid vector-plus-lexical retrieval, semantic caching, strict P99 latency budgets, and per-tenant cost attribution. Pixenox engineers resilient AI serving layers that run reliably across cloud, hybrid, and regulated on-premises environments.',
    architectureLayers: [
      {
        title: '1. Multi-Model Gateway & Deterministic Fallback Plane',
        detail:
          'Routes requests across proprietary APIs and self-hosted open-weight models based on task complexity, latency SLA, and data-residency rules—with automatic circuit breakers and provider failover.',
      },
      {
        title: '2. Hybrid Retrieval & Low-Latency Context Pipeline',
        detail:
          'Combines dense vector search, BM25 lexical matching, metadata RBAC filters, and reranking with sub-100ms retrieval targets so grounding stays accurate as corpora scale.',
      },
      {
        title: '3. FinOps Cost Control & OpenTelemetry Instrumentation',
        detail:
          'Tracks token consumption, cache hit ratios, TTFT (Time-to-First-Token), and error rates per tenant and workflow—integrating seamlessly with enterprise observability stacks.',
      },
    ],
    failureModes: [
      {
        symptom: 'Single LLM provider outage or rate-limit spike halts customer-facing workflows.',
        rootCause: 'Hardcoded direct API calls with no unified gateway, exponential backoff, or secondary model fallback.',
        engineeringFix: 'Deploy a centralized model gateway with provider health checks, token-bucket queuing, and verified fallback models.',
      },
      {
        symptom: 'Inference costs scale faster than revenue as user adoption grows.',
        rootCause: 'Sending uncached, oversized prompts to frontier reasoning models for routine classification and extraction.',
        engineeringFix: 'Introduce tiered model routing, prompt prefix caching, and compact open-weight models for structured tasks.',
      },
    ],
    metrics: [
      { label: 'Gateway Availability', target: 'Multi-Provider Failover', rationale: 'Eliminates single-vendor rate-limit and outage bottlenecks.' },
      { label: 'Retrieval Latency', target: '< 150ms P95 Hybrid Search', rationale: 'Keeps end-to-end streaming TTFT responsive under concurrent load.' },
      { label: 'Unit Economics', target: 'Per-Tenant Token Attribution', rationale: 'Prevents runaway spend with hard quotas and semantic caching.' },
    ],
    faqs: [
      {
        q: 'When should an enterprise self-host open-weight models instead of using proprietary LLM APIs?',
        a: 'Self-hosting open-weight models becomes economically and architecturally superior when workloads involve regulated PII/financial data residency, high-volume repetitive classification/extraction, or predictable steady-state GPU utilization.',
      },
      {
        q: 'How does Pixenox separate production AI infrastructure engineering from real-time observability?',
        a: 'This engineering practice builds the serving gateway, hybrid retrieval pipeline, and failover topology; for a deep dive into tracing, drift detection, and telemetry instrumentation, read our dedicated guide on Real-Time AI Infrastructure Visibility & Observability.',
      },
    ],
    relatedLinks: [
      { href: '/blog/real-time-ai-infrastructure-visibility-observability-guide', label: 'Deep-Dive Guide: Real-Time AI Infrastructure Visibility & Observability' },
      { href: '/blog/open-weights-or-proprietary-api-the-real-math-behind-enterprise-llm-deployment', label: 'Open-Weights vs. Proprietary API: Enterprise LLM Math' },
      { href: '/engineering/ai-systems', label: 'Explore AI Systems Engineering Pillar' },
    ],
  },

  'ai-visibility/ai-citation-monitoring': {
    eyebrow: 'Multi-Engine AI Citation Telemetry',
    heading: 'Measuring Brand Mentions, Citation Accuracy & Retrieval Share Across AI Search Engines',
    executiveSummary:
      'Traditional rank trackers cannot tell you whether ChatGPT Search, Perplexity, Claude, or Google AI Overviews cite your domain, misstate your capabilities, or recommend three competitors instead. Pixenox engineers structured AI Citation Monitoring workflows powered by Engenox—correlating multi-engine citation presence directly with live HTTP extractability, RFC 9309 bot access, and Google Search Console conversational query telemetry.',
    architectureLayers: [
      {
        title: '1. Query Fan-Out & Prompt-Set Telemetry',
        detail:
          'Combines live Google Search Console conversational long-tail queries with repeatable buyer evaluation benchmarks across product, comparison, and troubleshooting intents.',
      },
      {
        title: '2. Citation Provenance & Root-Cause Correlation',
        detail:
          'Maps every missed or inaccurate AI citation directly to its underlying technical cause: WAF 403 bot blocks, JS-dependent rendering, entity ambiguity, or missing third-party corroboration.',
      },
      {
        title: '3. Closed-Loop Remediation via Engenox OS',
        detail:
          'Turns telemetry findings into verifiable SSR, Schema.org @graph, Markdown twin, and IndexNow deployments rather than leaving teams with read-only dashboards.',
      },
    ],
    failureModes: [
      {
        symptom: 'Synthetic citation dashboards fluctuate daily and contradict actual pipeline or GSC trends.',
        rootCause: 'Single-run stateless LLM API checks that ignore non-deterministic web-search grounding and real user query distributions.',
        engineeringFix: 'Anchor monitoring to multi-run web-grounded sampling cross-referenced with real Google Search Console query+page data.',
      },
    ],
    metrics: [
      { label: 'Diagnostic Correlation', target: 'HTTP + GSC + Entity Parity', rationale: 'Links every citation gap to an actionable engineering fix.' },
      { label: 'Crawl Verification', target: '6-Bot RFC 9309 Coverage', rationale: 'Confirms OAI-SearchBot and PerplexityBot can actually fetch cited pages.' },
    ],
    faqs: [
      {
        q: 'Why does Perplexity cite competitors even when our site ranks on Google Page 1?',
        a: 'Common causes include WAF 403 blocks on PerplexityBot, heavy client-side rendering that hides core copy from JS-blind fetchers, weak entity disambiguation, or stronger third-party citations pointing to competing domains.',
      },
      {
        q: 'Can we audit our current AI citation readiness before deploying continuous monitoring?',
        a: 'Yes. Run our free 20-signal AI Visibility & GEO Readiness Checker at /tools/ai-visibility-checker to inspect live bot permissions, SSR extractability, and entity schema immediately.',
      },
    ],
    relatedLinks: [
      { href: '/blog/perplexity-and-chatgpt-citation-tracking-architecture', label: 'Perplexity & ChatGPT Citation Tracking Architecture' },
      { href: '/blog/why-perplexity-cites-competitors-instead-of-your-brand', label: 'Why Perplexity Cites Competitors Instead of Your Brand' },
      { href: '/compare/ai-visibility-platforms', label: 'Compare AI Visibility Platforms (2026 Buyer Guide)' },
    ],
  },

  'ai-visibility/structured-data-and-knowledge-graph-engineering': {
    eyebrow: 'Entity Graphs & Schema.org @graph',
    heading: 'Structured Data & Knowledge Graph Engineering for Unambiguous AI Entity Resolution',
    executiveSummary:
      'Disconnected per-page JSON-LD snippets fail to resolve brand ambiguity inside Google’s Knowledge Graph and LLM retrieval pipelines. Pixenox engineers persistent Schema.org @graph architectures—connecting Organization, Founder, Product, SoftwareApplication, TechArticle, Dataset, and FAQPage nodes through deterministic @id URIs and verified external Wikidata sameAs links so search engines and AI models recognize your exact legal and technical identity.',
    architectureLayers: [
      {
        title: '1. Persistent Root Entity @graph Architecture',
        detail:
          'Declares canonical @id anchors once at the root layout (Organization, WebSite, Founders, Flagship Software) so every downstream article, service, and dataset references a single verifiable entity graph without duplication.',
      },
      {
        title: '2. External Authority & Wikidata QID Disambiguation',
        detail:
          'Links core concepts, corporate registrations, and official profiles via sameAs and about/mentions properties anchored to Wikidata QIDs—eliminating phonetic brand collisions in entity extraction.',
      },
      {
        title: '3. Eligible Rich-Result & Speakable Schema Automation',
        detail:
          'Generates truthful, visible-content-matched BreadcrumbList, Dataset, FAQPage, Service, JobPosting, and SpeakableSpecification JSON-LD validated continuously in CI.',
      },
    ],
    failureModes: [
      {
        symptom: 'Search engines and LLMs confuse your company name with similarly named entities in other industries.',
        rootCause: 'Missing legalName, corporate identifiers, persistent @id references, and external sameAs corroboration.',
        engineeringFix: 'Deploy a unified root @graph tied to verifiable registry identifiers and consistent cross-web entity boilerplate.',
      },
      {
        symptom: 'Rich results fail to appear despite having JSON-LD scripts on the page.',
        rootCause: 'Schema claims contradict visible HTML content, omit required properties, or contain unescaped JSON syntax errors.',
        engineeringFix: 'Generate JSON-LD directly from the same typed data source that renders visible SSR HTML and validate 100% of blocks at build time.',
      },
    ],
    metrics: [
      { label: 'Graph Integrity', target: '100% Valid Connected @id Nodes', rationale: 'Zero orphaned schema fragments or JSON parse failures across all routes.' },
      { label: 'Rich Result Parsing', target: 'Verified via GSC URL Inspection', rationale: 'Confirms Google parses Breadcrumbs, Datasets, and eligible types cleanly.' },
    ],
    faqs: [
      {
        q: 'How does structured data improve Knowledge Graph visibility for an enterprise brand?',
        a: 'Structured data gives search engines and AI extraction pipelines explicit machine-readable triples (Organization → makes → Product, Person → founded → Organization) anchored to persistent @id URIs and external sameAs references, reducing entity ambiguity.',
      },
      {
        q: 'Why is a connected Schema.org @graph better than isolated JSON-LD blocks?',
        a: 'Isolated blocks force crawlers to guess whether the publisher of a blog post is the same organization that owns a product or dataset. A connected @graph binds every page into one verifiable corporate knowledge graph.',
      },
    ],
    relatedLinks: [
      { href: '/blog/structured-data-vs-knowledge-graphs-why-ai-needs-both-to-understand-your-busines', label: 'Structured Data vs. Knowledge Graphs: Why AI Needs Both' },
      { href: '/blog/query-fan-out-and-geo-architecture-2026-engineering-blueprint', label: '2026 Query Fan-Out & GEO Architecture Blueprint' },
      { href: '/tools/ai-visibility-checker', label: 'Inspect Your Site JSON-LD @graph Live' },
    ],
  },
};

export function getCapabilityDossier(serviceSlug: string, cardSlug: string): CapabilityDossier | null {
  return CAPABILITY_DOSSIERS[`${serviceSlug}/${cardSlug}`] ?? null;
}
