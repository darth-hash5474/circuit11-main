// Per-page <head> tags. Used twice: scripts/prerender.js writes them into each
// page's static HTML (what Google and link previews see), and <PageHead>
// swaps them in on client-side navigation so the tab title etc. stay right.

import { EMAIL, SHARE_IMAGE, SHARE_IMAGE_ALT, SITE_NAME, SITE_URL } from './site';
import { FAQS } from './data/faqs';
import { GAMES, GUIDES, HUBS, findGuide, gamePath, guidePath } from './data/seo/registry';
import type { Faq } from './data/seo/types';
import { LISTINGS, findCategory, listingPath } from './data/bots';
import { findGame } from './data/games';

const INDEX_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
const NOINDEX_ROBOTS = 'noindex, nofollow';

const ORG_DESCRIPTION =
  'Circuit11 makes AI bots and tools for competitive players, teams and leagues in CS2, League of Legends, VALORANT and Marvel Rivals, sold by subscription. Self-serve, serving the US.';

export type PageConfig = {
  title: string;
  description: string;
  ogTitle?: string;
  ogDescription?: string;
  // Pages with this get the JSON-LD graph.
  orgDescription?: string;
  faq?: boolean;
  // Extra JSON-LD nodes (Service, Article, BreadcrumbList, FAQPage...) for generated pages.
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

export const PAGES: Record<string, PageConfig> = {
  '/': {
    title: 'Circuit11: AI Bots & Tools for Competitive Gaming',
    description:
      'AI bots and tools for CS2, League of Legends, VALORANT and Marvel Rivals. Tuned for competitive leagues or casual communities. Self-serve, free to try, no calls.',
    ogTitle: 'Circuit11: Your Edge, Automated',
    ogDescription:
      'AI bots built for CS2, League, VALORANT and Marvel Rivals. Competitive or casual, tuned to your game, self-serve and free to try.',
    orgDescription: ORG_DESCRIPTION,
  },
  '/bots': {
    title: 'Esports AI Bots & Tools | Circuit11',
    description:
      'See the AI bots and tools for CS2, League of Legends, VALORANT and Marvel Rivals: coaching and review, scouting, team ops, league admin and community assistants.',
    ogTitle: 'Esports AI Bots | Circuit11',
    ogDescription:
      'Review, scouting and league-ops bots for CS2, League, VALORANT and Marvel Rivals. Competitive or casual, with the games each one supports.',
    orgDescription: ORG_DESCRIPTION,
    graph: [{ '@type': 'CollectionPage', name: 'Esports AI Bots', url: SITE_URL + '/bots' }],
  },
  '/games': {
    title: 'Games: CS2, League, VALORANT & Marvel Rivals | Circuit11',
    description:
      'Pick your game to see the AI bots and tools built for it: Counter-Strike 2, League of Legends, VALORANT and Marvel Rivals, for players, teams and leagues.',
    ogTitle: 'Games | Circuit11',
    ogDescription: 'AI bots and tools for CS2, League of Legends, VALORANT and Marvel Rivals.',
    orgDescription: ORG_DESCRIPTION,
  },
  '/faq': {
    title: 'Circuit11 FAQ: Bots, Games & Subscriptions',
    description:
      'Answers about our AI bots: which games, competitive versus casual bots, rules compliance, pricing and support.',
    ogTitle: 'FAQ | Circuit11',
    ogDescription: 'Common questions about our game bots and how support works without calls.',
    orgDescription: ORG_DESCRIPTION,
    faq: true,
  },
  '/contact': {
    title: 'Support | Circuit11',
    description:
      'Contact Circuit11 by email form: ask about a bot, request early access, or get support. No calls, we reply within one business day.',
    ogTitle: 'Support | Circuit11',
    ogDescription: 'Ask about a bot or request early access. Everything is by email, no calls.',
    orgDescription: ORG_DESCRIPTION,
  },
  '/terms': {
    title: 'Terms of Service | Circuit11',
    description: 'The terms for using Circuit11 and its Discord bots, including BotGuard plans, free trials, billing, cancellation and refunds.',
    ogTitle: 'Terms of Service | Circuit11',
    ogDescription: 'Terms for using Circuit11 and its Discord bots.',
    orgDescription: ORG_DESCRIPTION,
  },
  '/privacy': {
    title: 'Privacy Policy | Circuit11',
    description: 'What Circuit11 and the BotGuard Discord bot collect, why, who handles it, how long we keep it, and how to ask us to delete it.',
    ogTitle: 'Privacy Policy | Circuit11',
    ogDescription: 'What data Circuit11 and its Discord bots collect and your choices.',
    orgDescription: ORG_DESCRIPTION,
  },
  '/cart': {
    title: 'Your Cart | Circuit11',
    description: 'Your cart at Circuit11. Review what you picked and check out securely with Stripe.',
    noindex: true,
  },
  '/success': {
    title: 'Thank You | Circuit11',
    description: 'Your payment was successful. Thank you for choosing Circuit11.',
    noindex: true,
  },
  404: {
    title: 'Out of Bounds (404) | Circuit11',
    description: "That page doesn't exist. Respawn at Circuit11's homepage or check out the bots.",
    noindex: true,
    minimal: true,
  },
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

const faqNode = (path: string, faqs: Faq[]) => ({
  '@type': 'FAQPage',
  '@id': `${SITE_URL}${path}#faq`,
  mainEntity: faqs.map(({ question, answer }) => ({
    '@type': 'Question',
    name: question,
    acceptedAnswer: { '@type': 'Answer', text: answer },
  })),
});

// Adds the brand to a title only when it still fits in a search result.
const brand = (t: string) => (t.length + 12 <= 66 ? `${t} | Circuit11` : t);

const ORG_REF = { '@id': `${SITE_URL}/#organization` };

function generatedPage(pathname: string): PageConfig | undefined {
  const [, section, slug] = pathname.split('/');
  const base = { orgDescription: ORG_DESCRIPTION };

  if (pathname === '/guides')
    return { ...base, title: 'Esports AI Guides | Circuit11', description: 'Plain-language guides to AI in competitive gaming: how VOD and demo review works, running a league with less admin, and choosing a tool you can trust.', graph: [crumbs([['Home', '/'], ['Guides', '/guides']])] };

  if (section === 'bots') {
    const l = LISTINGS.find((x) => x.slug === slug);
    if (!l) return undefined;
    const path = listingPath(l.slug);
    return {
      ...base, title: brand(l.title), description: l.description, noindex: l.testOnly,
      graph: [
        { '@type': 'Product', '@id': `${SITE_URL}${path}#product`, name: l.name, description: l.description, url: SITE_URL + path, brand: ORG_REF, category: findCategory(l.category)?.name },
        crumbs([['Home', '/'], ['Bots', '/bots'], [l.name, path]]),
        faqNode(path, l.faqs),
      ],
    };
  }
  if (section === 'games') {
    const g = findGame(slug);
    if (!g) return undefined;
    const path = gamePath(g.slug);
    return {
      ...base, title: brand(g.title), description: g.description,
      graph: [
        { '@type': 'WebPage', '@id': `${SITE_URL}${path}#page`, name: g.h1, description: g.description, url: SITE_URL + path, about: g.name, isPartOf: { '@id': `${SITE_URL}/#website` } },
        crumbs([['Home', '/'], ['Games', '/games'], [g.name, path]]),
        faqNode(path, g.faqs),
      ],
    };
  }
  if (section === 'guides') {
    const g = findGuide(slug);
    if (!g) return undefined;
    const path = guidePath(g.slug);
    return {
      ...base, title: brand(g.title), description: g.description, ogType: 'article',
      graph: [
        { '@type': 'Article', '@id': `${SITE_URL}${path}#article`, headline: g.h1, description: g.description, datePublished: g.published, dateModified: g.updated, mainEntityOfPage: SITE_URL + path, author: ORG_REF, publisher: ORG_REF, image: SITE_URL + SHARE_IMAGE },
        crumbs([['Home', '/'], ['Guides', '/guides'], [g.h1, path]]),
        faqNode(path, g.faqs),
      ],
    };
  }
  return undefined;
}

export function getPage(pathname: string): PageConfig {
  return PAGES[pathname] || generatedPage(pathname) || (PAGES[404] as PageConfig);
}

// Every generated path, for tests.
export const GENERATED_PATHS = [
  ...HUBS,
  ...GAMES.map((g) => gamePath(g.slug)),
  ...LISTINGS.map((l) => listingPath(l.slug)),
  ...GUIDES.map((s) => guidePath(s.slug)),
];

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

const AREA_SERVED = { '@type': 'Country', name: 'United States' };

// Offers listed in the catalog. Prices are deliberately left out.
const OFFERS: [name: string, description: string][] = LISTINGS.filter((l) => !l.testOnly).map((l) => [l.name, l.description]);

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
      '@type': 'Organization',
      '@id': orgId,
      name: SITE_NAME,
      description: page.orgDescription,
      url: SITE_URL,
      email: EMAIL,
      image: SITE_URL + SHARE_IMAGE,
      logo: `${SITE_URL}/assets/logo.svg`,
      areaServed: AREA_SERVED,
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Esports AI bots and tools',
        itemListElement: OFFERS.map(([name, description]) => ({
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name,
            description,
            provider: { '@id': orgId },
            areaServed: AREA_SERVED,
          },
        })),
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
