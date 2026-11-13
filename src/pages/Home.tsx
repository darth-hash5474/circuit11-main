import { Link } from 'react-router';
import HowWeMeet from '../components/HowWeMeet';
import { AREAS, INDUSTRIES, SERVICES, areaPath, industryPath, servicePath } from '../data/seo/registry';

// Kansas outline in lon/lat, drawn to scale so each town sits where it really is.
const OUTLINE: [number, number][] = [
  [-102.05, 40.0], [-95.31, 40.0], [-94.9, 39.55], [-94.6, 39.15], [-94.62, 37.0], [-102.05, 37.0],
];
// Labels that would collide or run off the edge sit on the left of their dot, or above it.
const LEFT = new Set(['hutchinson', 'topeka', 'lawrence', 'manhattan', 'salina', 'garden-city', 'dodge-city']);
const ABOVE = new Set(['newton']);
const X0 = -102.05, Y0 = 40.0, SX = 0.7826 * 62, SY = 62;
const px = (lon: number) => 12 + (lon - X0) * SX;
const py = (lat: number) => 12 + (Y0 - lat) * SY;

function KansasChart() {
  const w = 12 + 7.45 * SX + 12;
  const h = 12 + 3 * SY + 12;
  const pts = OUTLINE.map(([lo, la]) => `${px(lo).toFixed(1)},${py(la).toFixed(1)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${w.toFixed(0)} ${h.toFixed(0)}`} role="img" aria-label="Map of Kansas, our home state, showing the towns we know best" className="w-full">
      <polygon points={pts} fill="#0d2f20" stroke="#4fcb85" strokeWidth="1.5" />
      {AREAS.filter((a) => !a.group).map((a) => (
        <Link key={a.slug} to={areaPath(a.slug)} aria-label={`${a.name}, Kansas`}>
          <circle cx={px(a.lon)} cy={py(a.lat)} r={a.slug === 'wichita' ? 6 : 4} fill={a.slug === 'wichita' ? '#e6b34a' : '#7ee0a6'} stroke="#06140e" strokeWidth="1.5" />
          <text
            x={px(a.lon) + (LEFT.has(a.slug) ? -8 : ABOVE.has(a.slug) ? 0 : 8)}
            y={py(a.lat) + (ABOVE.has(a.slug) ? -9 : 4)}
            textAnchor={LEFT.has(a.slug) ? 'end' : ABOVE.has(a.slug) ? 'middle' : 'start'}
            fontSize="11" fontFamily="B612, sans-serif" fill="#eaf6ee"
          >{a.name}</text>
        </Link>
      ))}
    </svg>
  );
}

const CHECKS = [
  'Opens in a few seconds on a phone',
  'Your hours, prices and number up front',
  'Set up for Google and nearby searches',
  'One clear way to call, book or ask',
  'You own it: no license fee, no lock-in',
];

const STEPS = [
  ['We talk', 'A free call over Zoom about how your business runs and what you want the site to do.'],
  ['You send what you have', 'Photos, services, hours, a logo if there is one. We write and fill in the gaps.'],
  ['We build and you review', 'You see a working site, not a mockup, and tell us what to change.'],
  ['Launch and hand-off', 'It goes live, you own it, and an optional care plan keeps it updated.'],
];

export default function Home() {
  return (
    <>
      <section className="band-navy" aria-labelledby="hero-heading">
        <div className="container-site grid gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-5 lg:px-8">
          <div className="lg:col-span-3">
            <h1 id="hero-heading" className="text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
              Websites, add-ons and software for small businesses, built in Wichita, Kansas
            </h1>
            <p className="mt-6 max-w-xl text-lg text-ink-800">
              We build fast websites, booking tools and software for the shops, salons, restaurants, trades and farms that keep their towns running, wherever those towns are. We are a small business too, so we keep it plain: posted prices, no jargon, and a real person who answers.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/contact" className="btn-primary bg-signal-400 text-[#1a1204] hover:bg-signal-300">Book a free call</Link>
              <Link to="/services" className="btn-secondary">See services</Link>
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

      <section className="section-pad pt-0" aria-labelledby="off-h">
        <div className="container-site">
          <h2 id="off-h" className="text-3xl font-bold tracking-tight text-ink-950">What we build</h2>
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

      <section className="section-pad pt-0" aria-labelledby="ks-h">
        <div className="container-site grid items-center gap-10 lg:grid-cols-2">
          <div>
            <h2 id="ks-h" className="text-3xl font-bold tracking-tight text-ink-950">Based in Wichita, working with you wherever you are</h2>
            <p className="mt-4 text-ink-700">
              Most of our clients never meet us in person. We work by Zoom, phone and email, so a plumber in Phoenix gets the same service as a salon down the street from us in Wichita.
            </p>
            <p className="mt-4"><Link to="/areas" className="text-link">See the Kansas towns we know best</Link></p>
          </div>
          <KansasChart />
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
