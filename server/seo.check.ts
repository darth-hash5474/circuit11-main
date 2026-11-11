import test from 'node:test';
import assert from 'node:assert/strict';
import { getPage, GENERATED_PATHS, headTags } from '../src/seo';
import { AREAS, GUIDES, INDUSTRIES, SERVICES, findGuide, findIndustry, findService, generatedRoutes, sitemapXml } from '../src/data/seo/registry';

test('every generated path has its own page config', () => {
  for (const p of GENERATED_PATHS) assert.ok(getPage(p).title !== getPage('/nope').title, p);
});

test('titles and descriptions are unique and a sane length', () => {
  const titles = new Set<string>();
  const descs = new Set<string>();
  for (const p of GENERATED_PATHS) {
    const { title, description } = getPage(p);
    assert.ok(title.length <= 75, `${p} title ${title.length}`);
    assert.ok(description.length >= 100 && description.length <= 175, `${p} description ${description.length}`);
    assert.ok(!titles.has(title), `duplicate title ${title}`);
    assert.ok(!descs.has(description), `duplicate description ${p}`);
    titles.add(title);
    descs.add(description);
  }
});

test('cross-links point at real entries', () => {
  for (const s of SERVICES) {
    s.related.industries.forEach((i) => assert.ok(findIndustry(i), `${s.slug} -> ${i}`));
    s.related.guides.forEach((g) => assert.ok(findGuide(g), `${s.slug} -> ${g}`));
  }
  for (const i of INDUSTRIES) {
    i.services.forEach((s) => assert.ok(findService(s), `${i.slug} -> ${s}`));
    i.guides.forEach((g) => assert.ok(findGuide(g), `${i.slug} -> ${g}`));
  }
  for (const a of AREAS) a.industries.forEach((i) => assert.ok(findIndustry(i), `${a.slug} -> ${i}`));
  for (const g of GUIDES) g.services.forEach((s) => assert.ok(findService(s), `${g.slug} -> ${s}`));
});

test('area pages carry distinct local content', () => {
  const locals = new Set(AREAS.flatMap((a) => a.local));
  assert.equal(locals.size, AREAS.reduce((n, a) => n + a.local.length, 0));
  for (const a of AREAS) assert.ok(a.local.length >= 3 && a.faqs.length >= 2, a.slug);
});

test('sitemap lists every indexable page once', () => {
  const xml = sitemapXml('https://devforgeict.com');
  const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  assert.equal(new Set(locs).size, locs.length);
  for (const r of generatedRoutes()) assert.ok(locs.includes('https://devforgeict.com' + r.path), r.path);
  assert.ok(!locs.some((l) => /dashboard|success/.test(l ?? '')));
});

test('generated pages emit canonical, breadcrumbs and FAQ markup', () => {
  const tags = headTags('/areas/wichita');
  assert.ok(tags.some((t) => t.attrs['rel'] === 'canonical' && t.attrs['href'] === 'https://devforgeict.com/areas/wichita'));
  const ld = tags.find((t) => t.attrs['type'] === 'application/ld+json')!.children!;
  assert.ok(ld.includes('BreadcrumbList') && ld.includes('FAQPage') && ld.includes('"Service"'));
});
