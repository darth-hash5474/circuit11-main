import { useParams } from 'react-router';
import NotFound from '../NotFound';
import { CtaBand, FaqList, LinkList, PageHeader } from '../../components/Parts';
import {
  AREAS, GUIDES, INDUSTRIES, SERVICES, areaPath, findArea, findGuide, findIndustry, findService,
  guidePath, industryPath, servicePath,
} from '../../data/seo/registry';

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

export function ServicePage() {
  const s = findService(useParams().slug);
  if (!s) return <NotFound />;
  return (
    <>
      <PageHeader trail={[['Home', '/'], ['Services', '/services'], [s.name]]} h1={s.h1} lede={s.lede} />
      <section className="section-pad">
        <Prose>
          {s.sections.map((sec) => (
            <div key={sec.heading} className="space-y-3 pb-4">
              <H2>{sec.heading}</H2>
              {sec.body.map((p) => <p key={p}>{p}</p>)}
            </div>
          ))}
          <H2>What is included</H2>
          <Bullets items={s.includes} />
        </Prose>
      </section>
      <LinkList
        heading="Who this is for"
        items={s.related.industries.flatMap((i) => { const x = findIndustry(i); return x ? [{ to: industryPath(x.slug), label: x.name }] : []; })}
      />
      <LinkList
        heading="Guides"
        items={s.related.guides.flatMap((g) => { const x = findGuide(g); return x ? [{ to: guidePath(x.slug), label: x.h1 }] : []; })}
      />
      <FaqList faqs={s.faqs} />
      <CtaBand />
    </>
  );
}

export function IndustryPage() {
  const s = findIndustry(useParams().slug);
  if (!s) return <NotFound />;
  return (
    <>
      <PageHeader trail={[['Home', '/'], ['Industries', '/industries'], [s.name]]} h1={s.h1} lede={s.lede} />
      <section className="section-pad">
        <Prose>
          {s.needs.map((n) => (
            <div key={n.heading} className="space-y-2 pb-4">
              <h2 className="text-xl font-bold text-ink-950">{n.heading}</h2>
              <p>{n.body}</p>
            </div>
          ))}
          <H2>What your site should have</H2>
          <Bullets items={s.onSite} />
          <H2>Common mistakes</H2>
          <Bullets items={s.mistakes} />
        </Prose>
      </section>
      <LinkList
        heading="How we can help"
        items={s.services.flatMap((id) => { const x = findService(id); return x ? [{ to: servicePath(x.slug), label: x.name }] : []; })}
      />
      <LinkList
        heading="Read next"
        items={s.guides.flatMap((id) => { const x = findGuide(id); return x ? [{ to: guidePath(x.slug), label: x.h1 }] : []; })}
      />
      <FaqList faqs={s.faqs} />
      <CtaBand />
    </>
  );
}

export function AreaPage() {
  const a = findArea(useParams().slug);
  if (!a) return <NotFound />;
  const nearby = AREAS.filter((x) => x.slug !== a.slug && (x.group === a.group || x.group === a.slug || x.slug === a.group)).slice(0, 4);
  return (
    <>
      <PageHeader trail={[['Home', '/'], ['Kansas', '/areas'], [a.name]]} h1={a.h1} lede={a.lede} />
      <section className="section-pad">
        <Prose>
          <H2>About working with {a.name} businesses</H2>
          {a.local.map((p) => <p key={p}>{p}</p>)}
          <H2>How people in {a.name} find us</H2>
          <p>{a.searchers}</p>
          <p className="border-l-4 border-signal-400 pl-4">
            {a.county}. We work with every client over Zoom, phone and email, so there is no travel and nothing to schedule around a drive.
          </p>
        </Prose>
      </section>
      <LinkList
        heading={`Popular in ${a.name}`}
        items={a.industries.flatMap((id) => { const x = findIndustry(id); return x ? [{ to: industryPath(x.slug), label: x.name }] : []; })}
      />
      <LinkList heading="What we build" items={SERVICES.map((x) => ({ to: servicePath(x.slug), label: x.name }))} />
      <FaqList faqs={a.faqs} />
      {nearby.length > 0 && <LinkList heading="Nearby" items={nearby.map((x) => ({ to: areaPath(x.slug), label: x.name, note: x.county }))} />}
      <CtaBand />
    </>
  );
}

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
        heading="Related services"
        items={g.services.flatMap((id) => { const x = findService(id); return x ? [{ to: servicePath(x.slug), label: x.name }] : []; })}
      />
      <FaqList faqs={g.faqs} />
      <CtaBand />
    </>
  );
}

export function IndustriesHub() {
  return (
    <>
      <PageHeader trail={[['Home', '/'], ['Industries']]} h1="Websites for the businesses that keep their towns running" lede="Pick your kind of business to see what its website needs to do, and what usually goes wrong." />
      <LinkList heading="Industries" items={INDUSTRIES.map((x) => ({ to: industryPath(x.slug), label: x.name, note: x.description.slice(0, 70) + '…' }))} />
      <CtaBand />
    </>
  );
}

export function AreasHub() {
  return (
    <>
      <PageHeader trail={[['Home', '/'], ['Kansas']]} h1="The Kansas towns we know best" lede="Based in Wichita. We work with small businesses anywhere by Zoom, phone and email, and these are the Kansas towns we know best." />
      <LinkList heading="Where we work" items={AREAS.map((x) => ({ to: areaPath(x.slug), label: x.name, note: x.county }))} />
      <CtaBand />
    </>
  );
}

export function GuidesHub() {
  return (
    <>
      <PageHeader trail={[['Home', '/'], ['Guides']]} h1="Plain-language guides for small business websites" lede="Short, practical answers to what small business owners ask us most." />
      <LinkList heading="Guides" items={GUIDES.map((x) => ({ to: guidePath(x.slug), label: x.h1 }))} />
      <CtaBand />
    </>
  );
}
