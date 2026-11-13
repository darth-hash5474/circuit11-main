// Per-page <head> tags. Used twice: scripts/prerender.js writes them into each
// page's static HTML (what Google and link previews see), and <PageHead>
// swaps them in on client-side navigation so the tab title etc. stay right.

import { EMAIL, SHARE_IMAGE, SHARE_IMAGE_ALT, SITE_NAME, SITE_URL } from './site';
import { FAQS } from './data/faqs';
import {
  AREAS, GUIDES, HUBS, INDUSTRIES, SERVICES, areaPath, findArea, findGuide, findIndustry, findService,
  guidePath, industryPath, servicePath,
} from './data/seo/registry';
import type { Faq } from './data/seo/types';
import { ADDONS, TEMPLATES, addonPath, findAddon, findTemplate, templatePath } from './data/catalog';

const INDEX_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
const NOINDEX_ROBOTS = 'noindex, nofollow';

const ORG_DESCRIPTION =
  'Circuit11 sells ready-made websites and software for small businesses anywhere in the US, and we make Circuit11 AI, an AI assistant that answers customer questions on your website.';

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
    title: 'Websites, Web Apps & Software for Small Business | Circuit11',
    description:
      'Circuit11 sells ready-made websites and software for small businesses: sites for your kind of business, plus Circuit11 AI, an AI assistant. Posted prices, set up online.',
    ogTitle: 'Circuit11: Websites & Software for Small Business',
    ogDescription:
      'Websites and web apps you own, plus an AI assistant for your site. Quick to load, easy to find on Google, priced in plain sight, and set up for you online.',
    orgDescription: ORG_DESCRIPTION,
  },
  '/services': {
    title: 'Services: Websites, Web Apps & Software | Circuit11',
    description:
      'Simple Sites for getting found, Multi-Layer Sites (web apps with logins and payments), and Circuit11 AI, our AI website assistant, for small businesses anywhere. Compare them.',
    ogTitle: 'Services: Websites, Web Apps & Software | Circuit11',
    ogDescription:
      'Simple Sites for getting found, Multi-Layer Sites for logins, payments & bookings, and ready-made software. Compare them side by side.',
    orgDescription: ORG_DESCRIPTION,
  },
  '/ai-assistant': {
    title: 'Circuit11 AI: An AI Assistant for Small Business Websites | Circuit11',
    description:
      'Circuit11 AI is an AI assistant for small-business websites, made by Circuit11. It answers customer questions from your info and hands tricky ones to you.',
    ogTitle: 'Circuit11 AI — Let Your Website Answer the Easy Questions',
    ogDescription:
      'An AI assistant for small-business websites. Answers from your info, always says it\'s an AI, and hands tricky questions to you. Free to try.',
    orgDescription: ORG_DESCRIPTION,
  },
  '/faq': {
    title: 'Web Design & Software FAQ | Circuit11',
    description:
      'Answers to common questions about Circuit11: timelines, Zoom meetings, ownership, local SEO, and our Circuit11 AI AI assistant, for small businesses anywhere in the US.',
    ogTitle: 'FAQ | Circuit11',
    ogDescription:
      'Common questions about our websites, web apps and software, and how we work with small businesses by Zoom and email.',
    orgDescription: ORG_DESCRIPTION,
    faq: true,
  },
  '/contact': {
    title: 'Contact Circuit11 | Questions & Free Call',
    description:
      'Get in touch with Circuit11 for a free website or web app quote, or questions about Circuit11 AI. We work with small businesses anywhere in the US by Zoom and email.',
    ogTitle: 'Contact | Circuit11',
    ogDescription:
      'Need a website, a web app, or help answering customer questions? We work with small businesses anywhere in the US by Zoom and email, and we answer fast.',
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
  '/dashboard': {
    title: 'Dashboard | Circuit11',
    description: 'Private operator dashboard.',
    noindex: true,
    minimal: true,
  },
  404: {
    title: 'Page Not Found | Circuit11',
    description: "The page you're looking for doesn't exist. Head back to Circuit11's homepage.",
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

  if (pathname === '/industries')
    return { ...base, title: 'Websites for Every Kind of Small Business | Circuit11', description: 'Websites and software for farms, salons, restaurants, contractors, auto shops, retail, wellness practices and nonprofits. See what your site needs to do.', graph: [crumbs([['Home', '/'], ['Industries', '/industries']])] };
  if (pathname === '/areas')
    return { ...base, title: 'Web Developer in Wichita & the Kansas Towns We Know Best | Circuit11', description: 'Based in Wichita, working by Zoom and email with small businesses anywhere. The Kansas towns we know best: Newton, Hutchinson, Salina, Manhattan, Topeka, Lawrence, Dodge City.', graph: [crumbs([['Home', '/'], ['Kansas', '/areas']])] };
  if (pathname === '/guides')
    return { ...base, title: 'Small Business Website Guides | Circuit11', description: 'Plain-language guides for small businesses: what a website costs, setting up a Google Business Profile, a website checklist, and Facebook versus a website.', graph: [crumbs([['Home', '/'], ['Guides', '/guides']])] };

  if (pathname === '/templates')
    return { ...base, title: 'Ready-Made Website Templates for Small Business | Circuit11', description: 'Website templates for auto shops, plumbers, salons, groomers, cafes and more. We set one up with your name and photos, and you own it. Add software like booking.', graph: [crumbs([['Home', '/'], ['Templates', '/templates']])] };
  if (pathname === '/addons')
    return { ...base, title: 'Website Add-ons: AI Assistant, Booking & More | Circuit11', description: 'Software that goes with your website: an AI assistant, online booking, review requests, a menu editor and a care plan. Works with our templates or your own site.', graph: [crumbs([['Home', '/'], ['Add-ons', '/addons']])] };
  if (section === 'templates') {
    const t = findTemplate(slug);
    if (!t) return undefined;
    const path = templatePath(t.slug);
    return {
      ...base, title: brand(t.title), description: t.description,
      graph: [
        { '@type': 'Product', '@id': `${SITE_URL}${path}#product`, name: `${t.name} website template`, description: t.description, url: SITE_URL + path, brand: ORG_REF },
        crumbs([['Home', '/'], ['Templates', '/templates'], [t.name, path]]),
        faqNode(path, t.faqs),
      ],
    };
  }
  if (section === 'addons') {
    const a = findAddon(slug);
    if (!a) return undefined;
    const path = addonPath(a.slug);
    return {
      ...base, title: brand(a.title), description: a.description,
      graph: [
        { '@type': 'Product', '@id': `${SITE_URL}${path}#product`, name: a.name, description: a.description, url: SITE_URL + path, brand: ORG_REF },
        crumbs([['Home', '/'], ['Add-ons', '/addons'], [a.name, path]]),
      ],
    };
  }
  if (section === 'services') {
    const s = findService(slug);
    if (!s) return undefined;
    const path = servicePath(s.slug);
    return {
      ...base, title: brand(s.title), description: s.description,
      graph: [
        { '@type': 'Service', '@id': `${SITE_URL}${path}#service`, name: s.name, serviceType: s.name, description: s.description, url: SITE_URL + path, provider: ORG_REF, areaServed: AREA_SERVED },
        crumbs([['Home', '/'], ['Services', '/services'], [s.name, path]]),
        faqNode(path, s.faqs),
      ],
    };
  }
  if (section === 'industries') {
    const s = findIndustry(slug);
    if (!s) return undefined;
    const path = industryPath(s.slug);
    return {
      ...base, title: brand(s.title), description: s.description,
      graph: [
        { '@type': 'WebPage', '@id': `${SITE_URL}${path}#page`, name: s.h1, description: s.description, url: SITE_URL + path, about: s.name, isPartOf: { '@id': `${SITE_URL}/#website` } },
        crumbs([['Home', '/'], ['Industries', '/industries'], [s.name, path]]),
        faqNode(path, s.faqs),
      ],
    };
  }
  if (section === 'areas') {
    const a = findArea(slug);
    if (!a) return undefined;
    const path = areaPath(a.slug);
    return {
      ...base, title: brand(a.title), description: a.description,
      graph: [
        { '@type': 'Service', '@id': `${SITE_URL}${path}#service`, name: `Web design and software for ${a.name}, KS businesses`, description: a.description, url: SITE_URL + path, provider: ORG_REF, areaServed: { '@type': 'City', name: a.name, containedInPlace: { '@type': 'State', name: 'Kansas' }, geo: { '@type': 'GeoCoordinates', latitude: a.lat, longitude: a.lon } } },
        crumbs([['Home', '/'], ['Kansas', '/areas'], [a.name, path]]),
        faqNode(path, a.faqs),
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
  '/templates',
  '/addons',
  ...TEMPLATES.map((t) => templatePath(t.slug)),
  ...ADDONS.map((a) => addonPath(a.slug)),
  ...SERVICES.map((s) => servicePath(s.slug)),
  ...INDUSTRIES.map((s) => industryPath(s.slug)),
  ...AREAS.map((s) => areaPath(s.slug)),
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

const AREA_SERVED = [
  { '@type': 'City', name: 'Wichita', containedInPlace: { '@type': 'State', name: 'KS' } },
  { '@type': 'State', name: 'Kansas' },
];

// Services listed in the offer catalog. Prices are deliberately left out.
const OFFERS: [name: string, description: string][] = [
  ['Simple Static Site', 'Custom multi-page static website. Fast, search-friendly, and fully yours at launch.'],
  ['Full Custom Web Application', 'Custom web application with secure authentication and two free code reviews after deployment.'],
  ['Circuit11 AI AI Assistant', 'Self-serve AI chat assistant for small-business websites, made by Circuit11. Answers customer questions from the business\'s own information, discloses that it is an AI, and hands conversations to a person when needed. Free plan available; early access.'],
  ['TLC (Monthly)', 'Optional post-launch care plan for any Circuit11 project, static site or web application: hosting and uptime monitoring, up to two small updates a month, and priority phone support. Cancel anytime.'],
  ['TLC (Quarterly)', 'Optional post-launch care plan for any Circuit11 project billed every three months: everything in the monthly TLC plan, plus one seasonal refresh of copy, photos, and a speed/security check.'],
  ['Static Site Bug Fix — Diagnostic', 'Flat diagnostic fee to investigate a static site issue, credited toward the repair cost if you approve the quote.'],
  ['Web App Bug Fix — Diagnostic', 'Flat diagnostic fee to investigate a web application issue, credited toward the repair cost if you approve the quote.'],
  ['Minor Bug Fix', 'Flat-rate fix for a minor issue such as a typo, broken link, image swap, or styling tweak, on either a static site or web application.'],
  ['Static Site Moderate Bug Fix', 'Flat-rate fix for a moderate static site issue such as a form or feature not working correctly.'],
  ['Web App Moderate Bug Fix', 'Flat-rate fix for a moderate web application issue such as a feature or logic bug.'],
];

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
      priceRange: '$$',
      areaServed: AREA_SERVED,
      geo: { '@type': 'GeoCoordinates', latitude: 37.6872, longitude: -97.3301 },
      openingHoursSpecification: [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          opens: '09:00',
          closes: '17:00',
        },
      ],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Websites, Web Applications & Business Software',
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
