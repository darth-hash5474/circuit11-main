// One place that knows every generated page. Pages, links, sitemap entries and prerender routes all come from here,
// so adding an entry to a data file is all it takes to publish a new page.

import { SERVICES } from './services';
import { INDUSTRIES } from './industries';
import { AREAS } from './areas';
import { GUIDES } from './guides';
import type { Area, Guide, Industry, Service } from './types';

export { SERVICES, INDUSTRIES, AREAS, GUIDES };
export type { Area, Guide, Industry, Service };

export const servicePath = (slug: string) => `/services/${slug}`;
export const industryPath = (slug: string) => `/industries/${slug}`;
export const areaPath = (slug: string) => `/areas/${slug}`;
export const guidePath = (slug: string) => `/guides/${slug}`;

import { ADDONS, TEMPLATES, addonPath, templatePath } from '../catalog';

export const HUBS = ['/industries', '/areas', '/guides'] as const;

export const findService = (slug?: string) => SERVICES.find((s) => s.slug === slug);
export const findIndustry = (slug?: string) => INDUSTRIES.find((s) => s.slug === slug);
export const findArea = (slug?: string) => AREAS.find((s) => s.slug === slug);
export const findGuide = (slug?: string) => GUIDES.find((s) => s.slug === slug);

export type Kind = 'service' | 'industry' | 'area' | 'guide' | 'hub' | 'template' | 'addon';

export interface GeneratedRoute {
  path: string;
  kind: Kind;
  lastmod: string;
  priority: number;
}

const BUILT = '2026-11-09';

export function generatedRoutes(): GeneratedRoute[] {
  return [
    ...SERVICES.map((s) => ({ path: servicePath(s.slug), kind: 'service' as const, lastmod: BUILT, priority: 0.9 })),
    ...['/templates', '/addons'].map((p) => ({ path: p, kind: 'hub' as const, lastmod: BUILT, priority: 0.9 })),
    ...TEMPLATES.map((t) => ({ path: templatePath(t.slug), kind: 'template' as const, lastmod: BUILT, priority: 0.8 })),
    ...ADDONS.map((a) => ({ path: addonPath(a.slug), kind: 'addon' as const, lastmod: BUILT, priority: 0.7 })),
    ...HUBS.map((p) => ({ path: p, kind: 'hub' as const, lastmod: BUILT, priority: 0.7 })),
    ...INDUSTRIES.map((s) => ({ path: industryPath(s.slug), kind: 'industry' as const, lastmod: BUILT, priority: 0.8 })),
    ...AREAS.map((s) => ({
      path: areaPath(s.slug),
      kind: 'area' as const,
      lastmod: BUILT,
      priority: s.slug === 'wichita' ? 0.9 : 0.7,
    })),
    ...GUIDES.map((s) => ({ path: guidePath(s.slug), kind: 'guide' as const, lastmod: s.updated, priority: 0.6 })),
  ];
}

// Static pages that are not generated.
export const STATIC_SITEMAP: { path: string; lastmod: string; priority: number }[] = [
  { path: '/', lastmod: BUILT, priority: 1.0 },
  { path: '/services', lastmod: BUILT, priority: 0.9 },
  { path: '/ai-assistant', lastmod: BUILT, priority: 0.8 },
  { path: '/faq', lastmod: BUILT, priority: 0.7 },
  { path: '/contact', lastmod: BUILT, priority: 0.8 },
];

export function sitemapXml(siteUrl: string): string {
  const all = [...STATIC_SITEMAP, ...generatedRoutes()];
  const urls = all
    .map(
      (r) =>
        `  <url>\n    <loc>${siteUrl}${r.path === '/' ? '/' : r.path}</loc>\n    <lastmod>${r.lastmod}</lastmod>\n    <priority>${r.priority.toFixed(1)}</priority>\n  </url>`
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
