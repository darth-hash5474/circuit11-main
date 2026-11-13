import test from 'node:test';
import assert from 'node:assert/strict';
import { getPage, GENERATED_PATHS, headTags } from '../src/seo';
import { GAMES, GUIDES, LISTINGS, findGuide, generatedRoutes, sitemapXml } from '../src/data/seo/registry';
import { CATEGORIES, findListing } from '../src/data/bots';
import { findGame } from '../src/data/games';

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
  for (const g of GUIDES) g.listings.forEach((l) => assert.ok(findListing(l), `${g.slug} -> ${l}`));
  for (const l of LISTINGS) {
    assert.ok(CATEGORIES.some((c) => c.slug === l.category), `${l.slug} category`);
    l.games.forEach((g) => assert.ok(findGame(g), `${l.slug} -> ${g}`));
  }
  assert.ok(findGuide(GUIDES[0]!.slug));
});

test('every game has bots for both a competitive and a casual crowd', () => {
  for (const g of GAMES) {
    const mine = LISTINGS.filter((l) => l.games.includes(g.slug));
    assert.ok(mine.some((l) => l.audience === 'competitive'), `${g.slug} competitive`);
    assert.ok(mine.some((l) => l.audience === 'casual'), `${g.slug} casual`);
  }
});

test('nothing local is left in the site data', () => {
  const text = JSON.stringify([LISTINGS, GAMES, GUIDES]);
  assert.ok(!/Wichita|Kansas|\bKS\b|Zoom/.test(text));
});

test('sitemap lists every indexable page once', () => {
  const xml = sitemapXml('https://circuit11.com');
  const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  assert.equal(new Set(locs).size, locs.length);
  for (const r of generatedRoutes().filter((x) => !x.noindex)) assert.ok(locs.includes('https://circuit11.com' + r.path), r.path);
  assert.ok(!locs.some((l) => /dashboard|success|cart/.test(l ?? '')));
});

test('generated pages emit canonical, breadcrumbs and FAQ markup', () => {
  const tags = headTags('/games/cs2');
  assert.ok(tags.some((t) => t.attrs['rel'] === 'canonical' && t.attrs['href'] === 'https://circuit11.com/games/cs2'));
  const ld = tags.find((t) => t.attrs['type'] === 'application/ld+json')!.children!;
  assert.ok(ld.includes('BreadcrumbList') && ld.includes('FAQPage'));
});
