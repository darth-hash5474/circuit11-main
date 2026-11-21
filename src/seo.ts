// Per-page <head> tags. Used twice: scripts/prerender.ts writes them into each
// page's static HTML (what Google and link previews see), and <PageHead>
// swaps them in on client-side navigation so the tab title etc. stay right.

import { EMAIL, SHARE_IMAGE, SHARE_IMAGE_ALT, SITE_NAME, SITE_URL } from './site';
import { FAQS } from './data/faqs';
import { PLANS, usd } from './data/services';

const INDEX_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
const NOINDEX_ROBOTS = 'noindex, nofollow';

const ORG_DESCRIPTION =
  'Circuit11 is a small web and software business in Wichita, Kansas. Website care plans from $99 a month, new websites and custom tools for Kansas small businesses.';

export type PageConfig = {
  title: string;
  description: string;
  ogTitle?: string;
  ogDescription?: string;
  // Pages with this get the JSON-LD graph.
  orgDescription?: string;
  faq?: boolean;
  // Extra JSON-LD nodes (BreadcrumbList, ...) for a page.
  graph?: Record<string, unknown>[];
  noindex?: boolean;
  ogType?: 'website' | 'article';
  // Only title, description, and robots — no canonical/OG/Twitter tags.
  minimal?: boolean;
};

export type HeadTag = {
  tag: 'title' | 'meta' | 'link' | 'script';
  attrs: Record<string, string>;
  children?: string;
};

const crumbs = (items: [name: string, path: string][]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name,
    item: SITE_URL + (path === '/' ? '/' : path),
  })),
});

export const PAGES: Record<string, PageConfig> = {
  '/': {
    title: 'Circuit11: Website Care & Custom Software in Kansas',
    description:
      'Websites kept running for a flat monthly price: updates, backups, monitoring and fixes. Based in Wichita, Kansas, serving small businesses across the state.',
    ogTitle: 'Circuit11: Your Website, Kept Running',
    ogDescription:
      'Website care plans from $99 a month, plus new websites and small custom tools for Kansas businesses. Based in Wichita.',
    orgDescription: ORG_DESCRIPTION,
  },
  '/plans': {
    title: 'Website Care Plans & Pricing | Circuit11',
    description:
      'Three website care plans with the price posted: monitoring, backups, updates and a monthly report. New websites and custom tools are quoted per project.',
    ogTitle: 'Website Care Plans | Circuit11',
    ogDescription: 'Care Basic, Standard and Plus, with prices up front. Month to month, and you own your site.',
    orgDescription: ORG_DESCRIPTION,
    graph: [crumbs([['Home', '/'], ['Plans', '/plans']])],
  },
  '/about': {
    title: 'About Circuit11: Web & IT Work in Wichita, KS',
    description:
      'Circuit11 is run by Gavin, a Wichita developer who builds and looks after websites and small tools, including the site and IT for Kiowa Gun Club.',
    ogTitle: 'About Circuit11',
    ogDescription: 'A one-person web and software business in Wichita, Kansas, with a plain way of working.',
    orgDescription: ORG_DESCRIPTION,
    graph: [crumbs([['Home', '/'], ['About', '/about']])],
  },
  '/faq': {
    title: 'Circuit11 FAQ: Care Plans, Websites & Pricing',
    description:
      'Answers about website care plans, new websites and custom tools: what is included, how pricing and cancelling work, and what happens if your site goes down.',
    ogTitle: 'FAQ | Circuit11',
    ogDescription: 'Common questions about care plans, pricing, ownership and how I work.',
    orgDescription: ORG_DESCRIPTION,
    faq: true,
  },
  '/contact': {
    title: 'Contact Circuit11 | Free Website Check in Wichita',
    description:
      'Ask for a free website check, a care plan, a new website or a custom tool. Send a note and I will reply by email within one business day.',
    ogTitle: 'Contact Circuit11',
    ogDescription: 'Ask for a free website check, a care plan, a new site or a custom tool. Replies within one business day.',
    orgDescription: ORG_DESCRIPTION,
  },
  '/terms': {
    title: 'Terms of Service | Circuit11',
    description: 'The terms for Circuit11 website care plans and projects: what is provided, billing, cancellation, ownership of your site, and liability.',
    ogTitle: 'Terms of Service | Circuit11',
    ogDescription: 'Terms for Circuit11 care plans and projects.',
    orgDescription: ORG_DESCRIPTION,
  },
  '/privacy': {
    title: 'Privacy Policy | Circuit11',
    description: 'What Circuit11 collects through the website and while working on yours, why, who handles it, how long it is kept, and how to ask for it to be deleted.',
    ogTitle: 'Privacy Policy | Circuit11',
    ogDescription: 'What data Circuit11 collects and your choices.',
    orgDescription: ORG_DESCRIPTION,
  },
  '/success': {
    title: 'Thank You | Circuit11',
    description: 'Your payment was successful. Thank you for choosing Circuit11.',
    noindex: true,
  },
  404: {
    title: 'Page Not Found (404) | Circuit11',
    description: "That page doesn't exist or has moved. Head back to Circuit11's homepage or look at the care plans.",
    noindex: true,
    minimal: true,
  },
};

export function getPage(pathname: string): PageConfig {
  return PAGES[pathname] || (PAGES[404] as PageConfig);
}

export function headTags(pathname: string): HeadTag[] {
  const page = getPage(pathname);
  const url = SITE_URL + (pathname === '/' ? '/' : pathname);
  const ogTitle = page.ogTitle || page.title;
  const ogDescription = page.ogDescription || page.description;
  const shareUrl = SITE_URL + SHARE_IMAGE;

  const tags: HeadTag[] = [
    { tag: 'title', attrs: {}, children: page.title },
    { tag: 'meta', attrs: { name: 'description', content: page.description } },
    { tag: 'meta', attrs: { name: 'robots', content: page.noindex ? NOINDEX_ROBOTS : INDEX_ROBOTS } },
  ];
  if (page.minimal) return tags;

  tags.push(
    { tag: 'link', attrs: { rel: 'canonical', href: url } },
    { tag: 'meta', attrs: { property: 'og:type', content: page.ogType || 'website' } },
    { tag: 'meta', attrs: { property: 'og:site_name', content: SITE_NAME } },
    { tag: 'meta', attrs: { property: 'og:url', content: url } },
    { tag: 'meta', attrs: { property: 'og:title', content: ogTitle } },
    { tag: 'meta', attrs: { property: 'og:description', content: ogDescription } },
    { tag: 'meta', attrs: { property: 'og:locale', content: 'en_US' } },
    { tag: 'meta', attrs: { property: 'og:image', content: shareUrl } },
    { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
    { tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
    { tag: 'meta', attrs: { property: 'og:image:alt', content: SHARE_IMAGE_ALT } },
    { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
    { tag: 'meta', attrs: { name: 'twitter:title', content: ogTitle } },
    { tag: 'meta', attrs: { name: 'twitter:description', content: ogDescription } },
    { tag: 'meta', attrs: { name: 'twitter:image', content: shareUrl } },
    { tag: 'meta', attrs: { name: 'twitter:image:alt', content: SHARE_IMAGE_ALT } }
  );

  if (page.orgDescription) {
    tags.push({
      tag: 'script',
      attrs: { type: 'application/ld+json' },
      children: JSON.stringify(jsonLd(page)),
    });
  }

  return tags;
}

const AREA_SERVED = { '@type': 'State', name: 'Kansas' };

// The care plans, with the same prices the plans page shows.
function offers(orgId: string) {
  return PLANS.map((p) => ({
    '@type': 'Offer',
    price: String(p.monthly),
    priceCurrency: 'USD',
    priceSpecification: {
      '@type': 'UnitPriceSpecification',
      price: String(p.monthly),
      priceCurrency: 'USD',
      unitCode: 'MON',
    },
    itemOffered: {
      '@type': 'Service',
      name: p.name,
      description: `${p.tagline} ${p.fit}`,
      provider: { '@id': orgId },
      areaServed: AREA_SERVED,
    },
  }));
}

function jsonLd(page: PageConfig) {
  const orgId = `${SITE_URL}/#organization`;
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      description: page.orgDescription,
      inLanguage: 'en',
      publisher: { '@id': orgId },
    },
    {
      '@type': 'ProfessionalService',
      '@id': orgId,
      name: SITE_NAME,
      description: page.orgDescription,
      url: SITE_URL,
      email: EMAIL,
      image: SITE_URL + SHARE_IMAGE,
      logo: `${SITE_URL}/assets/logo.svg`,
      // City and state only: there is no public street address.
      address: { '@type': 'PostalAddress', addressLocality: 'Wichita', addressRegion: 'KS', addressCountry: 'US' },
      areaServed: AREA_SERVED,
      priceRange: `${usd(PLANS[0]!.monthly)}-${usd(PLANS[PLANS.length - 1]!.monthly)} per month`,
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Website care plans',
        itemListElement: offers(orgId),
      },
    },
  ];

  if (page.graph) graph.push(...page.graph);

  if (page.faq) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${SITE_URL}/faq#faq`,
      mainEntity: FAQS.map(({ question, answer }) => ({
        '@type': 'Question',
        name: question,
        acceptedAnswer: { '@type': 'Answer', text: answer },
      })),
    });
  }

  return { '@context': 'https://schema.org', '@graph': graph };
}

const escapeHtml = (s: string) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Serialises headTags() for the prerendered HTML. Every tag gets data-head so
// the client knows which ones to replace on navigation.
export function headTagsToHtml(tags: HeadTag[]): string {
  return tags
    .map(({ tag, attrs, children }) => {
      const attrStr = Object.entries(attrs)
        .map(([k, v]) => ` ${k}="${escapeHtml(v)}"`)
        .join('');
      const open = `<${tag} data-head${attrStr}>`;
      if (tag === 'meta' || tag === 'link') return open;
      // JSON-LD must not be HTML-escaped, but a literal "</script" would end the tag early.
      const body = tag === 'script' ? (children ?? '').replace(/<\//g, '<\\/') : escapeHtml(children ?? '');
      return `${open}${body}</${tag}>`;
    })
    .join('\n    ');
}
