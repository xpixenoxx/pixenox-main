import { createPublicSupabaseClient, getCanonicalSiteUrl } from '@/lib/supabase/public';
import { unstable_cache } from 'next/cache';
import Link from 'next/link';
import type { Metadata } from 'next';
import type { ServiceCard, SeoConfig } from '@/lib/types/database';
import AllServicesInteractive from './AllServicesInteractive';

function slugifyCapability(title: string): string {
  return title
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export async function generateMetadata(): Promise<Metadata> {
  const supabase = createPublicSupabaseClient();
  const { data } = await supabase.from('seo_config').select('*').eq('page', 'engineering').limit(1).maybeSingle();
  const seo = data as SeoConfig | null;
  const baseUrl = getCanonicalSiteUrl();

  const title =
    seo?.title?.replace(/\s*\|\s*Pixenox\s*$/i, '').trim() ||
    'Engineering Capabilities — AI Systems, GEO & Data Platforms';
  const description =
    seo?.description ||
    'Three specialized engineering pillars: Production AI Systems, AI Visibility (GEO/AEO) powered by Engenox, and Enterprise Intelligence data unification.';

  return {
    title,
    description,
    keywords: seo?.keywords ?? [
      'AI systems engineering',
      'AI visibility engineering',
      'enterprise intelligence engineering',
      'Engenox',
    ],
    openGraph: {
      title: `${title} | Pixenox`,
      description,
      url: `${baseUrl}/engineering`,
      images: seo?.og_image_url ? [seo.og_image_url] : [],
    },
    alternates: { canonical: seo?.canonical_url || `${baseUrl}/engineering` },
  };
}

const getCachedServicesData = unstable_cache(
  async () => {
    const supabase = createPublicSupabaseClient();
    const [{ data: servicesData }, { data: heroData }] = await Promise.all([
      supabase
        .from('services_cards')
        .select('*')
        .eq('is_visible', true)
        .order('priority', { ascending: true }),
      supabase
        .from('page_hero_config')
        .select('*')
        .eq('page', 'services')
        .limit(1)
        .maybeSingle(),
    ]);

    if (!servicesData) {
      throw new Error('Failed to fetch services_cards');
    }

    return {
      services: servicesData as ServiceCard[],
      heroConfig: heroData,
    };
  },
  ['engineering-data-v2'],
  { revalidate: 3600, tags: ['engineering'] }
);

// ISR: revalidate every hour
export const revalidate = 3600;

export default async function ServicesHubPage() {
  const start = Date.now();
  const { services, heroConfig } = await getCachedServicesData();
  const dataTime = Date.now() - start;
  console.log(`[Timing] /engineering - Data fetch: ${dataTime}ms`);

  const baseUrl = getCanonicalSiteUrl();

  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${baseUrl}/engineering#collection`,
    url: `${baseUrl}/engineering`,
    name: 'Pixenox Engineering Capabilities',
    description:
      'Pixenox enterprise engineering disciplines: Production AI Systems, AI Visibility Engineering (GEO & AEO), and Enterprise Intelligence Engineering.',
    publisher: { '@id': `${baseUrl}/#organization` },
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: services
        .filter((s) => Boolean(s.page_slug))
        .map((s, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: s.title,
          url: `${baseUrl}/engineering/${s.page_slug}`,
        })),
    },
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: baseUrl },
      { '@type': 'ListItem', position: 2, name: 'Engineering', item: `${baseUrl}/engineering` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <AllServicesInteractive services={services} heroConfig={heroConfig} />

      <section
        aria-label="Complete Engineering Capability Directory"
        style={{
          background: '#050509',
          color: '#ffffff',
          padding: '64px 24px 96px',
          borderTop: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <div style={{ maxWidth: '1120px', margin: '0 auto', display: 'grid', gap: '32px' }}>
          <header style={{ display: 'grid', gap: '10px' }}>
            <span style={{ fontSize: '0.74rem', letterSpacing: '0.16em', textTransform: 'uppercase', color: '#c4b5fd', fontWeight: 700 }}>
              Full Architecture Index • 3 Pillars &amp; Specialized Capabilities
            </span>
            <h2 style={{ margin: 0, fontSize: 'clamp(1.5rem, 2.8vw, 2.1rem)', fontWeight: 700 }}>
              Explore Every Pixenox Engineering Capability
            </h2>
            <p style={{ margin: 0, color: 'rgba(255,255,255,0.75)', lineHeight: 1.65, maxWidth: '780px' }}>
              Each engineering discipline combines production system design, deterministic governance, and measurable
              operational reliability—backed by our proprietary{' '}
              <Link href="/products/engenox" style={{ color: '#c4b5fd', textDecoration: 'underline' }}>
                Engenox OS
              </Link>{' '}
              and live diagnostic tooling.
            </p>
          </header>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
            {services
              .filter((s) => Boolean(s.page_slug))
              .map((service) => {
                const items = Array.isArray(service.what_you_get_items)
                  ? (service.what_you_get_items as Array<{ title?: string; desc?: string }>)
                  : [];
                return (
                  <article
                    key={service.id}
                    style={{
                      padding: '24px',
                      borderRadius: '16px',
                      background: 'rgba(255,255,255,0.025)',
                      border: '1px solid rgba(255,255,255,0.09)',
                      display: 'grid',
                      gap: '14px',
                      alignContent: 'start',
                    }}
                  >
                    <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700 }}>
                      <Link
                        href={`/engineering/${service.page_slug}`}
                        style={{ color: '#ffffff', textDecoration: 'none' }}
                      >
                        {service.title}
                      </Link>
                    </h3>
                    {service.subheading && (
                      <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.6, color: 'rgba(255,255,255,0.72)' }}>
                        {service.subheading}
                      </p>
                    )}
                    {items.length > 0 && (
                      <ul style={{ margin: 0, paddingLeft: '18px', display: 'grid', gap: '8px', fontSize: '0.88rem' }}>
                        {items
                          .filter((it) => Boolean(it?.title))
                          .map((it) => {
                            const cardSlug = slugifyCapability(it.title!);
                            return (
                              <li key={cardSlug} style={{ color: 'rgba(255,255,255,0.45)' }}>
                                <Link
                                  href={`/engineering/${service.page_slug}/${cardSlug}`}
                                  style={{ color: '#d8b4fe', textDecoration: 'underline' }}
                                >
                                  {it.title}
                                </Link>
                              </li>
                            );
                          })}
                      </ul>
                    )}
                  </article>
                );
              })}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '18px', fontSize: '0.92rem' }}>
            <Link href="/compare/ai-visibility-platforms" style={{ color: '#c4b5fd', textDecoration: 'underline' }}>
              Compare GEO &amp; AEO Platforms (2026 Buyer Guide)
            </Link>
            <Link href="/tools/ai-visibility-checker" style={{ color: '#c4b5fd', textDecoration: 'underline' }}>
              Free 20-Signal AI Visibility Checker
            </Link>
            <Link href="/research/ai-visibility-benchmark-2026" style={{ color: '#c4b5fd', textDecoration: 'underline' }}>
              2026 50-Domain AI Visibility Benchmark
            </Link>
            <Link href="/work" style={{ color: '#c4b5fd', textDecoration: 'underline' }}>
              View Reference Architectures
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
