import { Link } from 'react-router';
import HowWeMeet from '../components/HowWeMeet';

const WHY_US = [
  {
    title: 'Loads in a Snap',
    body: 'No clunky page-builders or heavy plugins — just clean, lightweight pages that open quick on any phone or computer.',
    icon: <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />,
  },
  {
    title: 'Easy to Find on Google',
    body: 'We set things up so customers nearby find you first — with your name, hours, and location right where Google looks.',
    icon: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 6v6l4 2" />
      </>
    ),
  },
  {
    title: 'Works for Everyone',
    body: 'Built so every customer can use your site with ease — readable, easy to tap, and friendly to screen readers from day one.',
    icon: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
  },
];

const HIGHLIGHTS = [
  ['Wichita, KS', 'Kansas-Made, Not Outsourced'],
  ['You Own It', 'Custom Builds, No License Fees'],
  ['Zoom & Email', 'No Drive Required'],
  ['1 Business Day', 'We Get Back to You'],
];

const PATHS = [
  {
    icon: '/assets/build.svg',
    title: 'Need people to log in, pay, or book something?',
    body: 'If your business needs members to sign up, customers to pay online, or staff to manage things from a private dashboard, you need a custom web application.',
    to: '/services#multi-layer',
    cta: 'See Web App Examples',
  },
  {
    icon: '/assets/simple.svg',
    title: 'Just need customers to find you and call?',
    body: 'If you mainly need a great-looking site with your hours, services, and contact info that shows up on Google, a simple site does the job.',
    to: '/services#simple',
    cta: 'See Site Examples',
  },
  {
    icon: '/assets/chat.svg',
    title: 'Answering the same questions all day?',
    body: "CortexMods, our own AI assistant software, answers your customers' everyday questions on your website, day or night, and hands the tricky ones to you. Free to try, still in early access.",
    to: '/ai-assistant',
    cta: 'Meet CortexMods',
  },
];

// The hero's right-hand panel: a dashed flight path climbing past the three
// things the studio does. Purely decorative apart from the labels.
const LEGS = [
  { code: '01', label: 'Websites', note: 'Get found on Google' },
  { code: '02', label: 'Web Apps', note: 'Logins, payments, bookings' },
  { code: '03', label: 'Software', note: 'CortexMods AI assistant' },
];

function FlightPanel() {
  return (
    <div className="relative hidden rounded-2xl border border-brand-900 bg-ink-950/70 p-6 shadow-glow lg:block">
      <div className="flex items-center justify-between">
        <span className="mono-label text-brand-300">Flight plan</span>
        <span className="mono-label text-ink-400">KICT &rarr; your business</span>
      </div>
      <svg viewBox="0 0 400 190" className="mt-4 w-full" aria-hidden="true">
        <path d="M10 175 C 120 170, 190 120, 250 80 S 360 20, 392 14" fill="none" stroke="#3482f6" strokeWidth="2" className="flight-path" />
        <g fill="#0b1220" stroke="#8ec3ff" strokeWidth="2">
          <circle cx="70" cy="166" r="6" />
          <circle cx="200" cy="112" r="6" />
          <circle cx="318" cy="46" r="6" />
        </g>
        <g transform="translate(372 18) rotate(-24)">
          <path d="M-14 6 L16 0 L-14 -6 L-8 0 Z" fill="#bcdaff" />
        </g>
      </svg>
      <ol className="mt-4 grid grid-cols-3 gap-3">
        {LEGS.map(({ code, label, note }) => (
          <li key={code} className="rounded-lg border border-ink-800 bg-ink-900/70 p-3">
            <span className="mono-label text-signal-400">{code}</span>
            <p className="mt-1 font-semibold text-white">{label}</p>
            <p className="mt-0.5 text-xs text-ink-300">{note}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="hero-air relative overflow-hidden" aria-labelledby="hero-heading">
        <div className="section-pad relative">
          <div className="container-site grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div>
              <p className="mono-label mb-5 inline-flex items-center gap-2 rounded-md border border-brand-800 bg-brand-950/70 px-3 py-1.5 text-brand-300">
                <span className="h-2 w-2 animate-pulse rounded-full bg-signal-400" aria-hidden="true" />
                ICT &middot; Wichita, KS &middot; Serving all of Kansas
              </p>
              <h1 id="hero-heading" className="text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
                Websites, web apps &amp; software built for
                <span className="text-brand-300"> local businesses</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-200">
                We're a Wichita web studio and small software company. We build quick, good-looking websites and custom web apps that you own outright, and we make ready-made software that takes busywork off your plate. Honest prices, real conversations over Zoom, and no big-agency runaround.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link to="/contact" className="btn-primary">Let's Talk About Your Project</Link>
                <Link to="/services" className="inline-flex min-h-[2.75rem] items-center justify-center rounded-lg border border-ink-600 px-7 py-3 text-sm font-semibold text-white transition-colors hover:border-brand-300 hover:text-brand-200">See Services</Link>
              </div>
              <dl className="mt-10 grid grid-cols-2 gap-4 border-t border-ink-700 pt-8 sm:gap-6">
                <div>
                  <dt className="mono-label text-ink-300">Loads Fast</dt>
                  <dd className="text-2xl font-bold text-brand-300">Every Time</dd>
                </div>
                <div>
                  <dt className="mono-label text-ink-300">Launch In</dt>
                  <dd className="text-2xl font-bold text-white">7 Days+</dd>
                </div>
              </dl>
            </div>

            <FlightPanel />
          </div>
        </div>
      </section>

      {/* Why Us */}
      <section id="why-us" className="section-pad defer-paint bg-brand-950 text-white" aria-labelledby="why-heading">
        <div className="container-site">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <h2 id="why-heading" className="text-3xl font-bold tracking-tight sm:text-4xl">A neighbor who builds the tools your business runs on.</h2>
              <p className="mt-4 text-lg text-ink-200">A lot of small-business sites are slow, clunky, and hard to find on Google — and a custom web app can be even harder to get built without big-agency prices. We do two things about it. We build custom sites and web apps that are yours to keep, and we make our own subscription software for the jobs every small business shares, like answering customer questions. Quality worth paying for, priced for Main Street.</p>

              <ul className="mt-8 space-y-5">
                {WHY_US.map(({ title, body, icon }) => (
                  <li key={title} className="flex gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-brand-800 bg-ink-950/60 text-brand-300" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">{icon}</svg>
                    </span>
                    <div>
                      <h3 className="font-semibold text-white">{title}</h3>
                      <p className="mt-1 text-sm text-ink-200">{body}</p>
                    </div>
                  </li>
                ))}
              </ul>

              <p className="mt-8 text-sm text-ink-200">
                Need something more than a site — logins, dashboards, custom tools?{' '}
                <Link to="/services#multi-layer" className="text-brand-300 underline underline-offset-2 hover:text-white">See our web application work &rarr;</Link>
                <br />
                Tired of answering the same customer questions?{' '}
                <Link to="/ai-assistant" className="text-brand-300 underline underline-offset-2 hover:text-white">Meet CortexMods, our AI assistant &rarr;</Link>
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-4">
              {HIGHLIGHTS.map(([term, detail]) => (
                <div key={term} className="rounded-xl border border-brand-800 bg-ink-950/60 p-6 text-center">
                  <dt className="text-2xl font-extrabold text-brand-300">{term}</dt>
                  <dd className="mt-1 text-sm font-medium text-ink-200">{detail}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Two paths — which kind of site does this business need */}
      <section className="section-pad defer-paint" aria-labelledby="paths-heading">
        <div className="container-site">
          <div className="mx-auto max-w-2xl text-center">
            <h2 id="paths-heading" className="text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl">What does your business need?</h2>
            <p className="mt-4 text-lg text-ink-700">Not sure which one fits? Here's the plain-English version.</p>
          </div>
          <div className="mx-auto mt-12 grid max-w-6xl gap-6 md:grid-cols-2 lg:grid-cols-3">
            {PATHS.map(({ icon, title, body, to, cta }) => (
              <div key={to} className="card flex flex-col items-start gap-4">
                <img src={icon} alt="" width="24" height="24" />
                <div>
                  <h3 className="text-xl font-bold text-ink-900">{title}</h3>
                  <p className="mt-1 text-lg text-ink-600">{body}</p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Link to={to} className="btn-primary">{cta} &rarr;</Link>
                  <Link to="/contact" className="btn-secondary">{to === '/ai-assistant' ? 'Ask a Question' : 'Get a Free Quote'}</Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How meetings work: Zoom and email, rarely in person, never out of town */}
      <section className="section-pad pt-0 defer-paint" aria-labelledby="how-we-meet-heading">
        <div className="container-site">
          <div className="mx-auto max-w-3xl">
            <HowWeMeet />
          </div>
        </div>
      </section>
    </>
  );
}
