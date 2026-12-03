import Link from 'next/link';
import type { Metadata } from 'next';
import { getCanonicalSiteUrl } from '@/lib/supabase/public';
import VisibilityCheckerClient from './VisibilityCheckerClient';
import './visibility-checker.css';

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const baseUrl = getCanonicalSiteUrl();
  const title = 'Free AI Visibility & GEO Readiness Checker (20-Signal Live Audit)';
  const description =
    'Run a free live 20-signal AI visibility and GEO audit on any public URL: SSR extractability, RFC 9309 bot governance (OAI-SearchBot, PerplexityBot, ClaudeBot), Wikidata JSON-LD @graph, llms.txt, Content-Signal, and Accept: text/markdown.';

  return {
    title,
    description,
    openGraph: {
      title: `${title} | Pixenox`,
      description,
      url: `${baseUrl}/tools/ai-visibility-checker`,
      type: 'website',
    },
    alternates: {
      canonical: `${baseUrl}/tools/ai-visibility-checker`,
      types: {
        'text/markdown': `${baseUrl}/tools/ai-visibility-checker.md`,
      },
    },
  };
}

const CHECKER_FAQS = [
  {
    q: 'What does the AI Visibility & GEO Readiness Checker inspect?',
    a: 'It inspects live HTTP responses across 20 deterministic signals grouped into 5 pillars: Crawl & Bot Governance (25 pts, including RFC 9309 longest-path evaluation and live XML sitemap verification), SSR & AI Extractability (25 pts), Schema & Knowledge Graph (20 pts, including Wikidata sameAs and Speakable/FAQ schema), 2026 AI-Native Protocols (20 pts: llms.txt, Accept: text/markdown, Content-Signal, A2A Agent Card, Speculation Rules), and Discovery, Trust & Speed (10 pts).',
  },
  {
    q: 'How does the tool handle parked domains, 404 pages, or WAF-blocked hosts?',
    a: 'Before running any scoring logic, the diagnostic classifies DNS errors (NXDOMAIN), HTTP 4xx/5xx dead pages, anti-bot WAF interstitials (Cloudflare/Akamai/Imperva 403/503 challenges), non-HTML assets, and registrar parked-domain placeholders (Namecheap, GoDaddy, Sedo), surfacing an exact forensic alert instead of reporting a misleading score.',
  },
  {
    q: 'Why does the checker inspect raw server HTML without executing JavaScript?',
    a: 'Because production AI retrieval fetchers—such as OAI-SearchBot, PerplexityBot, and Claude-SearchBot—primarily parse initial server-rendered HTML and rarely wait for heavy client-side React hydration. If your core copy only appears after JavaScript execution, answer engines frequently see a blank shell and skip citing your domain.',
  },
  {
    q: 'What is the difference between GPTBot and OAI-SearchBot in robots.txt?',
    a: 'GPTBot crawls web content for OpenAI model training, whereas OAI-SearchBot retrieves live pages for ChatGPT Search citations. Many enterprises accidentally block OAI-SearchBot when trying to opt out of training, cutting off live citation traffic. Our RFC 9309 parser evaluates each bot separately so you can allow search retrieval while governing training independently.',
  },
  {
    q: 'Does adding /llms.txt automatically improve Google rankings or ChatGPT citations?',
    a: 'No. Google does not use /llms.txt as a direct ranking factor. Instead, /llms.txt v2 (linking to clean .md twins) works alongside SSR HTML, Accept: text/markdown negotiation, persistent Schema.org @graph entities, and third-party authority to help coding assistants and RAG pipelines ingest your documentation with lower token noise.',
  },
  {
    q: 'What is a good AI Visibility score for an enterprise B2B website?',
    a: 'In Pixenox’s 2026 50-domain empirical benchmark, the majority of enterprise sites score below 55/100 due to missing 2026 agent protocols, thin SSR templates, or accidental AI bot blocks. A score of 80+ indicates clean crawlability and structured entity clarity; 90+ indicates full 2026 machine-readability parity across Google AI Overviews, ChatGPT Search, Perplexity, and autonomous agents.',
  },
];

export default function AiVisibilityCheckerPage() {
  const baseUrl = getCanonicalSiteUrl();

  const webAppJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Pixenox AI Visibility & GEO Readiness Checker',
    url: `${baseUrl}/tools/ai-visibility-checker`,
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Web',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    description:
      'Live diagnostic tool auditing websites across SSR extractability, RFC 9309 AI crawler matrix, Schema.org entity graphs, llms.txt, Content-Signal directives, A2A Agent Cards, and Markdown content negotiation.',
    creator: { '@id': `${baseUrl}/#organization` },
  };

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: CHECKER_FAQS.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: baseUrl },
      { '@type': 'ListItem', position: 2, name: 'AI Visibility Checker', item: `${baseUrl}/tools/ai-visibility-checker` },
    ],
  };

  return (
    <main className="avc-page">
      <div className="avc-bg-grid" aria-hidden="true" />
      <div className="avc-aura" aria-hidden="true" />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

      <div className="avc-container">
        <header className="avc-hero">
          <nav aria-label="Breadcrumb" className="avc-breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span style={{ color: '#ffffff' }}>AI Visibility Checker</span>
          </nav>

          <span className="avc-eyebrow">Engenox Open Diagnostic • Live 20-Signal Telemetry</span>

          <h1 className="avc-title">AI Visibility &amp; GEO Readiness Checker</h1>

          <p className="avc-subtitle">
            Inspect any public website in real time across the exact machine stack powering ChatGPT Search, Perplexity,
            Claude, and Google AI Overviews: parked-domain &amp; WAF pre-screening, RFC 9309 bot rules, Wikidata-linked
            JSON-LD, <code>llms.txt</code>, <code>Content-Signal</code>, <code>Accept: text/markdown</code>, and Speculation Rules.
          </p>
        </header>

        <VisibilityCheckerClient />

        {/* Pillar 1: 5-Pillar Scoring Architecture */}
        <section aria-label="Scoring Methodology" className="avc-card" style={{ display: 'grid', gap: '18px' }}>
          <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 700 }}>
            20-Signal, 5-Pillar Diagnostic Architecture
          </h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.78)', lineHeight: 1.68 }}>
            Unlike browser-extension SEO widgets that execute full JavaScript and miss how autonomous retrieval pipelines
            actually parse your site, the Pixenox AI Visibility Checker inspects raw HTTP responses from the edge. Every
            public URL first passes through deterministic pre-screening gates—detecting DNS NXDOMAIN failures, HTTP
            4xx/5xx errors, Cloudflare/Akamai WAF 403 challenges, and registrar parked-domain placeholders—before being
            scored across five weighted engineering pillars.
          </p>

          <div style={{ overflowX: 'auto', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.1)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem', textAlign: 'left', minWidth: '680px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.03)', color: '#c4b5fd' }}>
                  <th style={{ padding: '12px 14px' }}>Scoring Pillar</th>
                  <th style={{ padding: '12px 14px' }}>Max Weight</th>
                  <th style={{ padding: '12px 14px' }}>Live Signals Verified</th>
                </tr>
              </thead>
              <tbody>
                {[
                  [
                    '1. Crawl & Bot Governance',
                    '25 pts',
                    'HTTP 200 reachability, robots.txt availability, RFC 9309 longest-path precedence for 6 major AI crawlers, and live XML sitemap validation.',
                  ],
                  [
                    '2. SSR & AI Extractability',
                    '25 pts',
                    'Server-rendered visible word count (without JS execution), clean <title>, <meta description>, self-referencing canonical, single <h1>, and max-image-preview:large.',
                  ],
                  [
                    '3. Schema & Knowledge Graph',
                    '20 pts',
                    'Structured JSON-LD @graph entity coverage, persistent @id wiring, external Wikidata/authority sameAs disambiguation, and Speakable/FAQ schema.',
                  ],
                  [
                    '4. 2026 AI-Native Protocols',
                    '20 pts',
                    '/llms.txt v2 directory & .md twin links, HTTP Accept: text/markdown content negotiation, Content-Signal usage directives, /.well-known/agent-card.json (A2A), and Speculation Rules.',
                  ],
                  [
                    '5. Discovery, Trust & Speed',
                    '10 pts',
                    'Edge Time-to-First-Byte (TTFB) latency parity, RSS/Atom feed autodiscovery, and RFC 9116 security.txt trust hygiene.',
                  ],
                ].map((row) => (
                  <tr key={row[0]} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <td style={{ padding: '12px 14px', fontWeight: 600, color: '#ffffff' }}>{row[0]}</td>
                    <td style={{ padding: '12px 14px', color: '#d8b4fe', fontWeight: 600 }}>{row[1]}</td>
                    <td style={{ padding: '12px 14px', color: 'rgba(255,255,255,0.75)', lineHeight: 1.55 }}>{row[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Pillar 2: 6-Bot Governance Matrix */}
        <section aria-label="AI Crawler Governance Matrix" className="avc-card" style={{ display: 'grid', gap: '16px' }}>
          <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 700 }}>
            6-Bot AI Crawler Governance Matrix (RFC 9309)
          </h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.78)', lineHeight: 1.68 }}>
            In our live 50-domain 2026 benchmark, <strong>34% of major enterprise websites blocked OAI-SearchBot</strong>—often
            unintentionally through broad wildcard rules or legacy WAF policies. The checker evaluates exact RFC 9309
            longest-path rules for six distinct AI user agents so engineering teams can separate <em>live search citation</em>{' '}
            from <em>model training</em>:
          </p>
          <div style={{ overflowX: 'auto', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.1)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem', textAlign: 'left', minWidth: '640px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.03)', color: '#c4b5fd' }}>
                  <th style={{ padding: '11px 14px' }}>Crawler User-Agent</th>
                  <th style={{ padding: '11px 14px' }}>Operator</th>
                  <th style={{ padding: '11px 14px' }}>Primary Function &amp; Impact</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['OAI-SearchBot', 'OpenAI', 'Powers live web retrieval and source citations inside ChatGPT Search. Blocking it removes your pages from ChatGPT answers.'],
                  ['GPTBot', 'OpenAI', 'Collects web corpus data for foundation model training. Can be governed separately from OAI-SearchBot.'],
                  ['PerplexityBot', 'Perplexity AI', 'Indexes and retrieves live passages for Perplexity answer cards and inline citation footnotes.'],
                  ['Claude-SearchBot / ClaudeBot', 'Anthropic', 'Supports Anthropic web search grounding and documentation retrieval for Claude assistants.'],
                  ['Google-Extended', 'Google', 'Controls whether content is used for Gemini foundation training without blocking standard Googlebot search indexing.'],
                  ['Applebot-Extended', 'Apple', 'Governs Apple Intelligence training usage independently of Spotlight and Safari search indexing.'],
                ].map((row) => (
                  <tr key={row[0]} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <td style={{ padding: '11px 14px', fontWeight: 600, color: '#ffffff', fontFamily: 'monospace' }}>{row[0]}</td>
                    <td style={{ padding: '11px 14px', color: '#d8b4fe' }}>{row[1]}</td>
                    <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.75)', lineHeight: 1.55 }}>{row[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Pillar 3: FAQs */}
        <section aria-label="AI Visibility Checker FAQs" className="avc-card" style={{ display: 'grid', gap: '14px' }}>
          <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 700 }}>
            Frequently Asked Questions About AI Visibility Auditing
          </h2>
          <div style={{ display: 'grid', gap: '10px' }}>
            {CHECKER_FAQS.map((f) => (
              <details
                key={f.q}
                style={{
                  padding: '15px 18px',
                  borderRadius: '12px',
                  background: 'rgba(255,255,255,0.025)',
                  border: '1px solid rgba(255,255,255,0.08)',
                }}
              >
                <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: '0.98rem', color: '#ffffff' }}>
                  {f.q}
                </summary>
                <p style={{ margin: '10px 0 0', lineHeight: 1.65, color: 'rgba(255,255,255,0.76)', fontSize: '0.93rem' }}>
                  {f.a}
                </p>
              </details>
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '18px', fontSize: '0.92rem', paddingTop: '8px' }}>
            <Link href="/compare/ai-visibility-platforms" style={{ color: '#c4b5fd', textDecoration: 'underline' }}>
              Compare GEO &amp; AEO Platforms (2026 Buyer Guide)
            </Link>
            <Link href="/research/ai-visibility-benchmark-2026" style={{ color: '#c4b5fd', textDecoration: 'underline' }}>
              Read the 50-Domain AI Visibility Benchmark
            </Link>
            <Link href="/engineering/ai-visibility" style={{ color: '#c4b5fd', textDecoration: 'underline' }}>
              Explore AI Visibility Engineering
            </Link>
            <Link href="/glossary" style={{ color: '#c4b5fd', textDecoration: 'underline' }}>
              GEO &amp; AEO Glossary
            </Link>
            <Link href="/products/engenox" style={{ color: '#c4b5fd', textDecoration: 'underline' }}>
              Explore Engenox OS
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
