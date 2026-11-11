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

const INDEX_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
const NOINDEX_ROBOTS = 'noindex, nofollow';

const ORG_DESCRIPTION =
  'DevForge ICT is a Wichita, KS web studio and software company. We build fast, affordable websites and custom web applications for Kansas small businesses, and we make DeskFlyAI, an AI assistant that answers customer questions on your website.';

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
    title: 'Web Design, Web Apps & Business Software | Wichita, KS',
    description:
      'DevForge ICT builds fast, affordable websites and custom web applications for Wichita and Kansas small businesses, and makes DeskFlyAI, an AI assistant for your website. Honest pricing, meetings over Zoom.',
    ogTitle: 'DevForge ICT — Wichita Web Design, Web Apps & Software',
    ogDescription:
      'Custom websites and web apps you own, plus ready-made software for Kansas small businesses. Quick to load, easy to find on Google, and priced for Main Street.',
    orgDescription: ORG_DESCRIPTION,
  },
  '/services': {
    title: 'Services — Websites, Web Apps & Software | Wichita, KS',
    description:
      'Simple Sites for getting found, Multi-Layer Sites (custom web apps with logins, payments & dashboards), and DeskFlyAI, our AI website assistant, for Wichita & Kansas businesses. Compare them and see live demos.',
    ogTitle: 'Services — Wichita, KS | DevForge ICT',
    ogDescription:
      'Simple Sites for getting found, Multi-Layer Sites for logins, payments & bookings, and ready-made software. Compare them side by side.',
    orgDescription: ORG_DESCRIPTION,
  },
  '/ai-assistant': {
    title: 'DeskFlyAI AI Assistant for Small Business Websites | Wichita, KS',
    description:
      'DeskFlyAI is an AI assistant for small-business websites, made in Wichita by DevForge ICT. It answers customer questions from your info and hands tricky ones to you. Free to try. Early access, still being built.',
    ogTitle: 'DeskFlyAI — Let Your Website Answer the Easy Questions',
    ogDescription:
      'An AI assistant for small-business websites, made in Wichita. Answers from your info, always says it\'s an AI, and hands tricky questions to you. Free to try.',
    orgDescription: ORG_DESCRIPTION,
  },
  '/faq': {
    title: 'Web Design & Software FAQ | Wichita, KS',
    description:
      'Answers to common questions about DevForge ICT — timelines, Zoom meetings, ownership, local SEO, and our DeskFlyAI AI assistant — for Wichita and Kansas businesses.',
    ogTitle: 'FAQ — Wichita, KS | DevForge ICT',
    ogDescription:
      'Common questions about our websites, web apps, software, and how we work with Wichita and Kansas businesses.',
    orgDescription: ORG_DESCRIPTION,
    faq: true,
  },
  '/contact': {
    title: 'Contact Us | Wichita, KS',
    description:
      'Get in touch with DevForge ICT for a free website or web app quote, or questions about DeskFlyAI. Serving Wichita and all of Kansas over Zoom and email. We respond within one business day.',
    ogTitle: 'Contact — Wichita, KS | DevForge ICT',
    ogDescription:
      'Need a website, a custom web app, or help answering customer questions? Serving Wichita and all of Kansas over Zoom and email. We respond within one business day.',
    orgDescription: ORG_DESCRIPTION,
  },
  '/success': {
    title: 'Thank You | DevForge ICT',
    description: 'Your payment was successful. Thank you for choosing DevForge ICT.',
    noindex: true,
  },
  '/dashboard': {
    title: 'Dashboard | DevForge ICT',
    description: 'Private operator dashboard.',
    noindex: true,
    minimal: true,
  },
  404: {
    title: 'Page Not Found | DevForge ICT',
    description: "The page you're looking for doesn't exist. Head back to DevForge ICT's homepage.",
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
const brand = (t: string) => (t.length + 15 <= 66 ? `${t} | DevForge ICT` : t);

const ORG_REF = { '@id': `${SITE_URL}/#organization` };

function generatedPage(pathname: string): PageConfig | undefined {
  const [, section, slug] = pathname.split('/');
  const base = { orgDescription: ORG_DESCRIPTION };

  if (pathname === '/industries')
    return { ...base, title: 'Websites for Kansas Industries | DevForge ICT', description: 'Websites and software for Kansas farms, salons, restaurants, contractors, auto shops, retail, wellness practices and churches. Pick your industry to see what your site needs.', graph: [crumbs([['Home', '/'], ['Industries', '/industries']])] };
  if (pathname === '/areas')
    return { ...base, title: 'Web Developer Serving Wichita & All of Kansas | DevForge ICT', description: 'Websites and software for small businesses in Wichita, Newton, Hutchinson, Salina, Manhattan, Topeka, Lawrence, Dodge City, Garden City and across Kansas, by Zoom and email.', graph: [crumbs([['Home', '/'], ['Kansas', '/areas']])] };
  if (pathname === '/guides')
    return { ...base, title: 'Small Business Website Guides | DevForge ICT', description: 'Plain-language guides for Kansas small businesses: what a website costs, setting up a Google Business Profile, a website checklist, and Facebook versus a website.', graph: [crumbs([['Home', '/'], ['Guides', '/guides']])] };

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
  ['DeskFlyAI AI Assistant', 'Self-serve AI chat assistant for small-business websites, made by DevForge ICT. Answers customer questions from the business\'s own information, discloses that it is an AI, and hands conversations to a person when needed. Free plan available; early access.'],
  ['TLC (Monthly)', 'Optional post-launch care plan for any DevForge ICT project, static site or web application: hosting and uptime monitoring, up to two small updates a month, and priority phone support. Cancel anytime.'],
  ['TLC (Quarterly)', 'Optional post-launch care plan for any DevForge ICT project billed every three months: everything in the monthly TLC plan, plus one seasonal refresh of copy, photos, and a speed/security check.'],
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
