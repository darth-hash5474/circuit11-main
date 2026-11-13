import { Link, useParams } from 'react-router';
import NotFound from './NotFound';
import { AddToCart } from '../cart';
import { CtaBand, FaqList, PageHeader } from '../components/Parts';
import {
  ADDONS, GENRES, SHOP_OPEN, TEMPLATES, addonPath, findAddon, findGenre, findTemplate, templatePath,
  type Addon, type Template,
} from '../data/catalog';

const Part = ({ children }: { children: string }) => (
  <span className="font-mono text-xs font-bold tracking-widest text-signal-400">{children}</span>
);
const H2 = ({ children, id }: { children: React.ReactNode; id?: string }) => (
  <h2 id={id} className="text-2xl font-bold tracking-tight text-ink-950 sm:text-3xl">{children}</h2>
);
const Bullets = ({ items }: { items: string[] }) => (
  <ul className="mt-4 list-disc space-y-2 pl-5 text-ink-700 marker:text-brand-300">
    {items.map((i) => <li key={i}>{i}</li>)}
  </ul>
);

function TemplateCard({ t }: { t: Template }) {
  return (
    <li className="border border-ink-300 bg-ink-100 hover:bg-ink-200">
      <Link to={templatePath(t.slug)} className="block h-full p-5">
        <Part>{t.part}</Part>
        <h3 className="mt-2 text-lg font-bold text-ink-950">{t.name}</h3>
        <p className="mt-1 text-sm text-ink-600">For {t.kind}</p>
        <p className="mt-3 text-sm text-ink-700">{t.features.slice(0, 3).join(' · ')}</p>
        <span className="mt-4 inline-block text-sm font-bold text-link">See this template</span>
      </Link>
    </li>
  );
}

function AddonCard({ a }: { a: Addon }) {
  return (
    <li className="border border-ink-300 bg-ink-100 hover:bg-ink-200">
      <Link to={addonPath(a.slug)} className="block h-full p-5">
        <Part>{a.part}</Part>
        <h3 className="mt-2 text-lg font-bold text-ink-950">{a.name}</h3>
        <p className="mt-2 text-sm text-ink-700">{a.lede}</p>
        <p className="mt-3 font-mono text-xs text-ink-600">{a.price ?? 'Priced on your free call'} · {a.billing}</p>
      </Link>
    </li>
  );
}

export function TemplatesHub() {
  return (
    <>
      <PageHeader
        trail={[['Home', '/'], ['Templates']]}
        h1="Ready-made websites for the way your business works"
        lede="Pick the one closest to your business. We set it up with your name, photos, hours and prices, and you own it when it launches."
      />
      {GENRES.map((g) => (
        <section key={g.slug} id={g.slug} className="section-pad pt-10" aria-labelledby={`${g.slug}-h`}>
          <div className="container-site">
            <H2 id={`${g.slug}-h`}>{g.name}</H2>
            <p className="mt-2 max-w-2xl text-ink-700">{g.blurb}</p>
            <ul className="mt-6 grid gap-px border border-ink-300 bg-ink-300 sm:grid-cols-2 lg:grid-cols-3">
              {TEMPLATES.filter((t) => t.genre === g.slug).map((t) => <TemplateCard key={t.slug} t={t} />)}
            </ul>
          </div>
        </section>
      ))}
      <section className="section-pad pt-0" aria-labelledby="hub-addons-h">
        <div className="container-site">
          <H2 id="hub-addons-h">Add software to any template</H2>
          <p className="mt-2 max-w-2xl text-ink-700">An AI assistant, online booking, review requests, a menu editor and a care plan.</p>
          <p className="mt-4"><Link to="/addons" className="text-link">See all add-ons</Link></p>
        </div>
      </section>
      <section className="section-pad pt-0" aria-labelledby="not-listed-h">
        <div className="container-site max-w-3xl">
          <H2 id="not-listed-h">Don't see your kind of business?</H2>
          <p className="mt-3 text-ink-700">
            Tell us what you do. We add new kinds of templates based on what people ask for, and we also build custom sites and web apps.{' '}
            <Link to="/services" className="text-link">See custom builds</Link>.
          </p>
        </div>
      </section>
      <CtaBand />
    </>
  );
}

export function TemplatePage() {
  const t = findTemplate(useParams().slug);
  if (!t) return <NotFound />;
  const genre = findGenre(t.genre);
  const addons = t.addons.flatMap((s) => { const a = findAddon(s); return a ? [a] : []; });
  return (
    <>
      <PageHeader
        trail={[['Home', '/'], ['Templates', '/templates'], [t.name]]}
        h1={t.h1}
        lede={t.lede}
      />
      <section className="section-pad" aria-labelledby="tpl-includes-h">
        <div className="container-site grid gap-10 lg:grid-cols-3">
          <div className="space-y-10 lg:col-span-2">
            <div>
              <Part>{t.part}</Part>
              <H2 id="tpl-includes-h">What is on it</H2>
              <Bullets items={t.features} />
            </div>
            <div>
              <H2>Pages</H2>
              <Bullets items={t.pages} />
            </div>
            <div>
              <H2>What we need from you</H2>
              <Bullets items={['Your business name, logo and colors if you have them', 'Photos of your work, your place or your team', 'Your services or menu, with prices', 'Your hours, address and phone number']} />
              <p className="mt-4 text-ink-700">Missing something? We write the wording and fill the gaps, and you review a working site before anything goes live.</p>
            </div>
          </div>
          <aside className="h-fit border border-ink-300 bg-ink-100 p-6" aria-label="Order this template">
            <Part>{t.part}</Part>
            <h2 className="mt-1 text-xl font-bold text-ink-950">{t.name}</h2>
            <p className="mt-1 text-sm text-ink-600">{genre?.name}: {t.kind}</p>
            <p className="mt-4 text-ink-700">
              {t.price ?? 'Template pricing is confirmed on a short free call.'}{' '}
              <Link to="/services" className="text-link">See what we charge today</Link>.
            </p>
            <AddToCart item={{ kind: 'template', slug: t.slug }} />
            {!(SHOP_OPEN && t.priceCents) && <Link to="/contact" className="btn-primary mt-5 w-full bg-signal-400 text-[#1a1204] hover:bg-signal-300">Ask about {t.name}</Link>}
            <p className="mt-3 text-xs text-ink-600">Set up and supported online. You own the site.</p>
          </aside>
        </div>
      </section>
      <section className="section-pad pt-0" aria-labelledby="tpl-addons-h">
        <div className="container-site">
          <H2 id="tpl-addons-h">Add-ons that fit</H2>
          <ul className="mt-6 grid gap-px border border-ink-300 bg-ink-300 sm:grid-cols-3">
            {addons.map((a) => <AddonCard key={a.slug} a={a} />)}
          </ul>
        </div>
      </section>
      <FaqList faqs={t.faqs} />
      <CtaBand />
    </>
  );
}

export function AddonsHub() {
  return (
    <>
      <PageHeader
        trail={[['Home', '/'], ['Add-ons']]}
        h1="Software that goes with your website"
        lede="Add an assistant, booking, review requests, a menu editor or a care plan to a template site, or to a site you already have."
      />
      <section className="section-pad" aria-labelledby="addons-h">
        <div className="container-site">
          <H2 id="addons-h">Add-ons</H2>
          <ul className="mt-6 grid gap-px border border-ink-300 bg-ink-300 sm:grid-cols-2 lg:grid-cols-3">
            {ADDONS.map((a) => <AddonCard key={a.slug} a={a} />)}
          </ul>
        </div>
      </section>
      <CtaBand />
    </>
  );
}

export function AddonPage() {
  const a = findAddon(useParams().slug);
  if (!a) return <NotFound />;
  const templates = TEMPLATES.filter((t) => t.addons.includes(a.slug));
  return (
    <>
      <PageHeader trail={[['Home', '/'], ['Add-ons', '/addons'], [a.name]]} h1={a.h1} lede={a.lede} />
      <section className="section-pad" aria-labelledby="addon-does-h">
        <div className="container-site grid gap-10 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Part>{a.part}</Part>
            <H2 id="addon-does-h">What it does</H2>
            <Bullets items={a.what} />
            <div className="mt-10">
              <H2>Works with these templates</H2>
              <Bullets items={templates.map((t) => `${t.name}: ${t.kind}`)} />
              <p className="mt-4 text-ink-700">It also works on a site you already have. <Link to="/contact" className="text-link">Ask us</Link>.</p>
            </div>
          </div>
          <aside className="h-fit border border-ink-300 bg-ink-100 p-6" aria-label="About this add-on">
            <Part>{a.part}</Part>
            <h2 className="mt-1 text-xl font-bold text-ink-950">{a.name}</h2>
            <p className="mt-2 font-mono text-sm text-ink-700">{a.price ?? 'Priced on your free call'} · {a.billing}</p>
            <AddToCart item={{ kind: 'addon', slug: a.slug }} />
            {!(SHOP_OPEN && (a.monthlyCents || a.onceCents)) && <Link to="/contact" className="btn-primary mt-5 w-full bg-signal-400 text-[#1a1204] hover:bg-signal-300">Ask about {a.name}</Link>}
          </aside>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
