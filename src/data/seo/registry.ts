// The list of pages that go in the sitemap. Add a page here, in PAGES (src/seo.ts) and in ROUTES (scripts/prerender.ts).

const BUILT = '2026-11-21';

export const STATIC_SITEMAP: { path: string; lastmod: string; priority: number }[] = [
  { path: '/', lastmod: BUILT, priority: 1.0 },
  { path: '/plans', lastmod: BUILT, priority: 0.9 },
  { path: '/about', lastmod: BUILT, priority: 0.7 },
  { path: '/faq', lastmod: BUILT, priority: 0.7 },
  { path: '/contact', lastmod: BUILT, priority: 0.7 },
  { path: '/terms', lastmod: BUILT, priority: 0.3 },
  { path: '/privacy', lastmod: BUILT, priority: 0.3 },
];

export function sitemapXml(siteUrl: string): string {
  const urls = STATIC_SITEMAP.map(
    (r) =>
      `  <url>\n    <loc>${siteUrl}${r.path === '/' ? '/' : r.path}</loc>\n    <lastmod>${r.lastmod}</lastmod>\n    <priority>${r.priority.toFixed(1)}</priority>\n  </url>`
  ).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
