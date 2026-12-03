import { Link } from 'react-router';
import { CtaBand } from '../components/Parts';
import { AREA_SERVED, HOW_I_WORK, PLANS, PROJECTS, STEPS, WHO_FOR, usd } from '../data/services';

const BRIEF: [string, string][] = [
  ['Based in', 'Wichita, KS'],
  ['Serving', 'Businesses across Kansas'],
  ['Work', 'Remote: email, with a call or video if you prefer'],
  ['Pricing', 'Care plans posted; projects quoted in writing'],
  ['Replies', 'Within one business day'],
];

export default function Home() {
  return (
    <>
      <section className="band-navy" aria-labelledby="hero-heading">
        <div className="container-site grid gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-5 lg:px-8">
          <div className="lg:col-span-3">
            <p className="mono-label text-signal-400">Wichita, Kansas · Website care and custom software</p>
            <h1 id="hero-heading" className="mt-4 text-5xl font-bold leading-none tracking-tight text-white sm:text-6xl lg:text-7xl">
              Your website, <span className="text-signal-400">kept running.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-ink-800">
              I build websites for small businesses and look after them for a flat monthly price: updates, backups, monitoring and fixes, with a plain report every month. When you need something more, like a booking form or a quote tool, I build that too.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/plans" className="btn-primary">See the plans</Link>
              <Link to="/contact?topic=check" className="btn-secondary">Get a free site check</Link>
            </div>
          </div>
          <div className="hud p-6 lg:col-span-2">
            <h2 className="font-sans text-base font-bold tracking-widest text-brand-300">At a glance</h2>
            <dl className="mt-3">
              {BRIEF.map(([k, v]) => (
                <div key={k} className="hud-row"><dt className="hud-key">{k}</dt><dd className="hud-val">{v}</dd></div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="section-pad" aria-labelledby="plans-h">
        <div className="container-site">
          <h2 id="plans-h" className="text-3xl font-bold tracking-tight text-ink-950">Care plans, with prices posted</h2>
          <p className="mt-3 max-w-2xl text-ink-700">Month to month. You own your site, and you can cancel any time.</p>
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {PLANS.map((p) => (
              <li key={p.slug}>
                <Link to={`/plans#${p.slug}`} className="card block h-full">
                  {p.featured && <span className="tag tag-hot">Most popular</span>}
                  <h3 className="mt-3 text-xl font-bold text-ink-950">{p.name}</h3>
                  <p className="mt-1 font-mono text-2xl font-bold text-brand-200">{usd(p.monthly)}<span className="text-sm font-semibold text-ink-600"> / month</span></p>
                  <p className="mt-3 text-sm text-ink-700">{p.tagline}</p>
                  <span className="mt-4 inline-block font-sans text-sm font-bold uppercase tracking-widest text-brand-300">See {p.name} details &rarr;</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section-pad pt-0" aria-labelledby="work-h">
        <div className="container-site">
          <h2 id="work-h" className="text-3xl font-bold tracking-tight text-ink-950">And when you need more built</h2>
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {PROJECTS.map((o) => (
              <li key={o.id}>
                <Link to={`/plans#${o.id}`} className="card block h-full">
                  <h3 className="text-xl font-bold text-ink-950">{o.title}</h3>
                  <p className="mt-2 text-ink-700">{o.blurb}</p>
                  <span className="mt-4 inline-block font-sans text-sm font-bold uppercase tracking-widest text-brand-300">Learn more &rarr;</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section-pad pt-0" aria-labelledby="how-h">
        <div className="container-site">
          <h2 id="how-h" className="text-3xl font-bold tracking-tight text-ink-950">How it works</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {STEPS.map(([t, b], i) => (
              <li key={t} className="border-t-2 border-signal-400 pt-4">
                <span className="font-sans text-sm font-bold uppercase tracking-widest text-brand-300">Step {i + 1}</span>
                <h3 className="mt-1 text-xl font-bold text-ink-950">{t}</h3>
                <p className="mt-2 text-sm text-ink-700">{b}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section-pad pt-0" aria-labelledby="quality-h">
        <div className="container-site">
          <h2 id="quality-h" className="text-3xl font-bold tracking-tight text-ink-950">How I keep a site healthy</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {HOW_I_WORK.map(([t, b]) => (
              <li key={t} className="card">
                <h3 className="text-lg font-bold text-ink-950">{t}</h3>
                <p className="mt-2 text-sm text-ink-700">{b}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section-pad pt-0" aria-labelledby="who-h">
        <div className="container-site">
          <h2 id="who-h" className="text-3xl font-bold tracking-tight text-ink-950">Who I work with</h2>
          <p className="mt-3 max-w-2xl text-ink-700">Small businesses and groups in {AREA_SERVED}, including:</p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {WHO_FOR.map(([t, b]) => (
              <li key={t} className="card">
                <h3 className="text-lg font-bold text-ink-950">{t}</h3>
                <p className="mt-2 text-sm text-ink-700">{b}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-ink-700">Want to know who is behind Circuit11? <Link to="/about" className="text-link">Read about me and my work</Link>.</p>
        </div>
      </section>

      <section className="section-pad pt-0" aria-labelledby="work-done-h">
        <div className="container-site">
          <h2 id="work-done-h" className="text-3xl font-bold tracking-tight text-ink-950">Recent work</h2>
          <div className="card mt-8">
            <h3 className="text-xl font-bold text-ink-950">Kiowa Gun Club, Great Bend</h3>
            <p className="mt-2 text-ink-700">A member-owned shooting range. I built and look after its website: online membership applications with document uploads, match schedules and a member portal, kept running on a monthly care arrangement.</p>
            <a href="https://www.kiowagunclub.org" className="text-link mt-3 inline-block" rel="noopener">Visit kiowagunclub.org</a>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
