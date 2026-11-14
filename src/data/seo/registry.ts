// One place that knows every generated page. Pages, links, sitemap entries and prerender routes all come from here,
// so adding an entry to a data file is all it takes to publish a new page.

import { GUIDES } from './guides';
import { LISTINGS, listingPath } from '../bots';
import { GAMES, gamePath } from '../games';
import type { Guide } from './types';

export { GUIDES, LISTINGS, GAMES };
export type { Guide };

export const guidePath = (slug: string) => `/guides/${slug}`;
export { listingPath, gamePath };

export const HUBS = ['/bots', '/games', '/guides'] as const;

export const findGuide = (slug?: string) => GUIDES.find((s) => s.slug === slug);

export type Kind = 'listing' | 'game' | 'guide' | 'hub';

export interface GeneratedRoute {
  path: string;
  kind: Kind;
  lastmod: string;
  priority: number;
  noindex?: boolean;
}

const BUILT = '2026-11-13';

export function generatedRoutes(): GeneratedRoute[] {
  return [
    ...HUBS.map((p) => ({ path: p, kind: 'hub' as const, lastmod: BUILT, priority: p === '/bots' || p === '/games' ? 0.9 : 0.7 })),
    ...GAMES.map((g) => ({ path: gamePath(g.slug), kind: 'game' as const, lastmod: BUILT, priority: 0.9 })),
    ...LISTINGS.map((l) => ({ path: listingPath(l.slug), kind: 'listing' as const, lastmod: BUILT, priority: 0.8, noindex: l.testOnly })),
    ...GUIDES.map((s) => ({ path: guidePath(s.slug), kind: 'guide' as const, lastmod: s.updated, priority: 0.6 })),
  ];
}

// Static pages that are not generated.
export const STATIC_SITEMAP: { path: string; lastmod: string; priority: number }[] = [
  { path: '/', lastmod: BUILT, priority: 1.0 },
  { path: '/faq', lastmod: BUILT, priority: 0.7 },
  { path: '/contact', lastmod: BUILT, priority: 0.7 },
  { path: '/terms', lastmod: BUILT, priority: 0.3 },
  { path: '/privacy', lastmod: BUILT, priority: 0.3 },
];

export function sitemapXml(siteUrl: string): string {
  const all = [...STATIC_SITEMAP, ...generatedRoutes().filter((r) => !r.noindex)];
  const urls = all
    .map(
      (r) =>
        `  <url>\n    <loc>${siteUrl}${r.path === '/' ? '/' : r.path}</loc>\n    <lastmod>${r.lastmod}</lastmod>\n    <priority>${r.priority.toFixed(1)}</priority>\n  </url>`
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
