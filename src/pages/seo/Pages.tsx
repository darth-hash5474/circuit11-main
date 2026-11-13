import { useParams } from 'react-router';
import NotFound from '../NotFound';
import { CtaBand, FaqList, LinkList, PageHeader } from '../../components/Parts';
import { GUIDES, findGuide, guidePath, listingPath } from '../../data/seo/registry';
import { findListing } from '../../data/bots';

const Prose = ({ children }: { children: React.ReactNode }) => (
  <div className="container-site max-w-3xl space-y-4 text-ink-700">{children}</div>
);
const H2 = ({ children }: { children: React.ReactNode }) => (
  <h2 className="text-2xl font-bold tracking-tight text-ink-950">{children}</h2>
);
const Bullets = ({ items }: { items: string[] }) => (
  <ul className="list-disc space-y-2 pl-5 marker:text-brand-300">
    {items.map((i) => <li key={i}>{i}</li>)}
  </ul>
);

export function GuidePage() {
  const g = findGuide(useParams().slug);
  if (!g) return <NotFound />;
  return (
    <>
      <PageHeader trail={[['Home', '/'], ['Guides', '/guides'], [g.title]]} h1={g.h1} lede={g.lede} />
      <section className="section-pad">
        <Prose>
          <p className="text-sm text-ink-500">Updated <time dateTime={g.updated}>{g.updated}</time></p>
          {g.sections.map((sec) => (
            <div key={sec.heading} className="space-y-3 pb-4">
              <H2>{sec.heading}</H2>
              {sec.body.map((p) => <p key={p}>{p}</p>)}
              {sec.list && <Bullets items={sec.list} />}
            </div>
          ))}
        </Prose>
      </section>
      <LinkList
        heading="Try it on the marketplace"
        items={g.listings.flatMap((id) => { const x = findListing(id); return x ? [{ to: listingPath(x.slug), label: x.name, note: x.status }] : []; })}
      />
      <FaqList faqs={g.faqs} />
      <CtaBand />
    </>
  );
}

export function GuidesHub() {
  return (
    <>
      <PageHeader trail={[['Home', '/'], ['Guides']]} h1="Plain-language guides to automating with AI" lede="Short, practical answers to what people ask before they bring AI into their work." />
      <LinkList heading="Guides" items={GUIDES.map((x) => ({ to: guidePath(x.slug), label: x.h1 }))} />
      <CtaBand />
    </>
  );
}
