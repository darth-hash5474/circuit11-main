import { Link } from 'react-router';
import HowWeMeet from '../components/HowWeMeet';
import { GENRES, TEMPLATES } from '../data/catalog';
import { INDUSTRIES, SERVICES, industryPath, servicePath } from '../data/seo/registry';

const CHECKS = [
  'Opens in a few seconds on a phone',
  'Your hours, prices and number up front',
  'Set up for Google and nearby searches',
  'One clear way to call, book or ask',
  'You own it: no license fee, no lock-in',
];

const STEPS = [
  ['Pick a starting point', 'A short free call over Zoom about how your business runs and what you want the site to do.'],
  ['You send what you have', 'Photos, services, hours, a logo if there is one. We write and fill in the gaps.'],
  ['We set it up, you review', 'You see a working site, not a mockup, and tell us what to change.'],
  ['Launch and hand-off', 'It goes live, you own it, and an optional care plan keeps it updated.'],
];

export default function Home() {
  return (
    <>
      <section className="band-navy" aria-labelledby="hero-heading">
        <div className="container-site grid gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-5 lg:px-8">
          <div className="lg:col-span-3">
            <h1 id="hero-heading" className="text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
              Ready-made websites and software for small businesses
            </h1>
            <p className="mt-6 max-w-xl text-lg text-ink-800">
              Start from a site made for your kind of business, add the software you need, and have it live in days. Posted prices, no jargon, and you own what you buy.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/contact" className="btn-primary bg-signal-400 text-[#1a1204] hover:bg-signal-300">Book a free call</Link>
              <Link to="/services" className="btn-secondary">See what we build</Link>
            </div>
          </div>
          <div className="border border-ink-300 bg-ink-100 p-6 lg:col-span-2">
            <h2 className="font-sans text-base font-bold text-white">Every site we build has</h2>
            <ul className="mt-4 divide-y divide-ink-300">
              {CHECKS.map((c) => (
                <li key={c} className="flex gap-3 py-2.5 text-ink-900">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#d9ad43" strokeWidth="3" className="mt-1 shrink-0" aria-hidden="true"><path d="M4 12l5 5L20 6" /></svg>
                  {c}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="section-pad" aria-labelledby="ind-h">
        <div className="container-site">
          <h2 id="ind-h" className="text-3xl font-bold tracking-tight text-ink-950">Built for the way your business works</h2>
          <p className="mt-3 max-w-2xl text-ink-700">Pick your kind of business to see what its website needs to do.</p>
          <ul className="mt-8 grid border-t border-ink-300 sm:grid-cols-2 lg:grid-cols-4">
            {INDUSTRIES.map((i) => (
              <li key={i.slug} className="border-b border-ink-300 sm:border-r sm:[&:nth-child(2n)]:border-r-0 lg:[&:nth-child(2n)]:border-r lg:[&:nth-child(4n)]:border-r-0">
                <Link to={industryPath(i.slug)} className="block px-4 py-5 hover:bg-ink-200">
                  <span className="font-sans font-bold text-brand-300">{i.name}</span>
                  <span className="mt-1 block text-sm text-ink-600">{i.needs[0].heading}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section-pad pt-0" aria-labelledby="tpl-h">
        <div className="container-site">
          <h2 id="tpl-h" className="text-3xl font-bold tracking-tight text-ink-950">Start from a template</h2>
          <p className="mt-3 max-w-2xl text-ink-700">Ready-made sites for {TEMPLATES.length} kinds of business. We set one up with your name, photos and prices.</p>
          <ul className="mt-8 grid gap-px border border-ink-300 bg-ink-300 md:grid-cols-3">
            {GENRES.map((g) => (
              <li key={g.slug} className="bg-ink-100">
                <Link to={`/templates#${g.slug}`} className="block h-full p-6 hover:bg-ink-200">
                  <h3 className="text-lg font-bold text-ink-950">{g.name}</h3>
                  <p className="mt-2 text-sm text-ink-700">{g.blurb}</p>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6"><Link to="/templates" className="text-link">See all templates</Link> or <Link to="/addons" className="text-link">browse add-ons</Link>.</p>
        </div>
      </section>

      <section className="section-pad pt-0" aria-labelledby="off-h">
        <div className="container-site">
          <h2 id="off-h" className="text-3xl font-bold tracking-tight text-ink-950">Sites and software, ready to start from</h2>
          <div className="mt-8 grid gap-px border border-ink-300 bg-ink-300 md:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map((s) => (
              <Link key={s.slug} to={servicePath(s.slug)} className="bg-ink-100 p-6 hover:bg-ink-200">
                <h3 className="text-lg font-bold text-ink-950">{s.name}</h3>
                <p className="mt-2 text-sm text-ink-700">{s.lede}</p>
              </Link>
            ))}
          </div>
          <p className="mt-6 text-ink-700">
            Tired of answering the same customer questions all day?{' '}
            <Link to="/ai-assistant" className="text-link">Meet Circuit11 AI, our AI assistant for your website.</Link>
          </p>
        </div>
      </section>

      <section className="section-pad pt-0" aria-labelledby="proc-h">
        <div className="container-site">
          <h2 id="proc-h" className="text-3xl font-bold tracking-tight text-ink-950">How a project goes</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-4">
            {STEPS.map(([t, b], i) => (
              <li key={t} className="border-t-2 border-brand-700 pt-4">
                <span className="font-sans text-sm font-bold text-brand-300">Step {i + 1}</span>
                <h3 className="mt-1 text-lg font-bold text-ink-950">{t}</h3>
                <p className="mt-2 text-sm text-ink-700">{b}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>


      <section className="section-pad pt-0" aria-labelledby="how-we-meet-heading">
        <div className="container-site">
          <div className="mx-auto max-w-3xl"><HowWeMeet /></div>
        </div>
      </section>
    </>
  );
}
