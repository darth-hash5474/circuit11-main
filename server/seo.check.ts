import test from 'node:test';
import assert from 'node:assert/strict';
import { PAGES, getPage, headTags } from '../src/seo';
import { STATIC_SITEMAP, sitemapXml } from '../src/data/seo/registry';
import { FAQS } from '../src/data/faqs';
import { ALL_PLANS_INCLUDE, PLANS, PROJECTS, STEPS, WHO_FOR, HOW_I_WORK } from '../src/data/services';

const indexable = Object.entries(PAGES).filter(([, p]) => !p.noindex);

test('every indexable page has a unique title and description of a sane length', () => {
  const titles = new Set<string>();
  const descs = new Set<string>();
  for (const [path, { title, description }] of indexable) {
    assert.ok(title.length <= 75, `${path} title ${title.length}`);
    assert.ok(description.length >= 100 && description.length <= 175, `${path} description ${description.length}`);
    assert.ok(!titles.has(title), `duplicate title ${title}`);
    assert.ok(!descs.has(description), `duplicate description ${path}`);
    titles.add(title);
    descs.add(description);
  }
});

test('unknown paths get the noindex 404 page', () => {
  const page = getPage('/nope');
  assert.equal(page.noindex, true);
  assert.equal(page.minimal, true);
});

test('the sitemap lists every indexable page once, and nothing else', () => {
  const xml = sitemapXml('https://circuit11.com');
  const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  assert.equal(new Set(locs).size, locs.length);
  for (const [path] of indexable) assert.ok(locs.includes('https://circuit11.com' + (path === '/' ? '/' : path)), path);
  assert.equal(locs.length, indexable.length);
  assert.ok(STATIC_SITEMAP.every((r) => PAGES[r.path]), 'every sitemap entry has a page config');
  assert.ok(!locs.some((l) => /success|cart|dashboard/.test(l ?? '')));
});

test('the plans have three distinct, rising prices and real content', () => {
  assert.equal(PLANS.length, 3);
  const prices = PLANS.map((p) => p.monthly);
  assert.deepEqual([...prices].sort((a, b) => a - b), prices, 'plans run from cheapest to dearest');
  assert.equal(new Set(prices).size, prices.length);
  assert.equal(PLANS.filter((p) => p.featured).length, 1);
  for (const p of PLANS) assert.ok(p.includes.length >= 4, p.slug);
  assert.ok(ALL_PLANS_INCLUDE.length > 0 && PROJECTS.length === 2 && STEPS.length === 3 && WHO_FOR.length > 0 && HOW_I_WORK.length > 0);
});

test('the structured data shows the same prices as the plans page', () => {
  const tags = headTags('/');
  const ld = JSON.parse(tags.find((t) => t.attrs['type'] === 'application/ld+json')!.children!) as { '@graph': Record<string, any>[] };
  const org = ld['@graph'].find((n) => n['@type'] === 'ProfessionalService')!;
  const offers = org.hasOfferCatalog.itemListElement as { price: string; itemOffered: { name: string } }[];
  assert.deepEqual(offers.map((o) => [o.itemOffered.name, o.price]), PLANS.map((p) => [p.name, String(p.monthly)]));
  assert.equal(org.address.addressLocality, 'Wichita');
  assert.equal(org.address.addressRegion, 'KS');
});

test('pages emit canonical, breadcrumbs and FAQ markup', () => {
  const plans = headTags('/plans');
  assert.ok(plans.some((t) => t.attrs['rel'] === 'canonical' && t.attrs['href'] === 'https://circuit11.com/plans'));
  assert.ok(plans.find((t) => t.attrs['type'] === 'application/ld+json')!.children!.includes('BreadcrumbList'));
  const faq = headTags('/faq').find((t) => t.attrs['type'] === 'application/ld+json')!.children!;
  assert.ok(faq.includes('FAQPage'));
  for (const { question } of FAQS) assert.ok(faq.includes(JSON.stringify(question).slice(1, -1)), question);
});

test('nothing from the old esports bots store is left in the site data or the page tags', () => {
  const text = JSON.stringify([PLANS, PROJECTS, FAQS, PAGES, ALL_PLANS_INCLUDE, STEPS, WHO_FOR, HOW_I_WORK]);
  assert.ok(!/BotGuard|Discord|CS2|Counter-Strike|VALORANT|League of Legends|Marvel|esports|Valve|Riot/i.test(text));
});
