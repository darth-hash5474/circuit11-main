import { Link } from 'react-router';
import type { Faq } from '../data/seo/types';

export function Breadcrumbs({ trail }: { trail: [label: string, to?: string][] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-ink-500">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {trail.map(([label, to], i) => (
          <li key={label} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true">/</span>}
            {to ? <Link to={to} className="text-link">{label}</Link> : <span aria-current="page">{label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHeader({ trail, h1, lede }: { trail: [string, string?][]; h1: string; lede: string }) {
  return (
    <section className="band-navy">
      <div className="container-site px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="[&_a]:text-brand-200 [&_*]:text-ink-700">
          <Breadcrumbs trail={trail} />
        </div>
        <h1 className="mt-6 max-w-3xl text-3xl font-bold tracking-tight text-white sm:text-5xl">{h1}</h1>
        <p className="mt-5 max-w-2xl text-lg text-ink-800">{lede}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/contact" className="btn-primary bg-signal-400 text-[#1a1204] hover:bg-signal-300">Book a free call</Link>
          <Link to="/services" className="btn-secondary">See services</Link>
        </div>
      </div>
    </section>
  );
}

export function FaqList({ faqs, heading = 'Common questions' }: { faqs: Faq[]; heading?: string }) {
  return (
    <section className="section-pad" aria-labelledby="faq-h">
      <div className="container-site max-w-3xl">
        <h2 id="faq-h" className="text-2xl font-bold tracking-tight text-ink-950 sm:text-3xl">{heading}</h2>
        <div className="mt-8 divide-y divide-ink-200 border-y border-ink-200">
          {faqs.map(({ question, answer }) => (
            <details key={question} className="group py-4">
              <summary className="cursor-pointer font-sans text-lg font-bold text-ink-900 marker:content-none [&::-webkit-details-marker]:hidden">
                <span className="flex items-start justify-between gap-4">
                  <span>{question}</span>
                  <span className="shrink-0 text-brand-300 transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                </span>
              </summary>
              <p className="mt-3 text-ink-700">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function LinkList({ heading, items }: { heading: string; items: { to: string; label: string; note?: string }[] }) {
  if (!items.length) return null;
  return (
    <section className="section-pad pt-0" aria-label={heading}>
      <div className="container-site max-w-3xl">
        <h2 className="text-xl font-bold text-ink-950">{heading}</h2>
        <ul className="mt-4 divide-y divide-ink-200 border-y border-ink-200">
          {items.map((i) => (
            <li key={i.to}>
              <Link to={i.to} className="flex items-baseline justify-between gap-4 py-3 hover:bg-ink-200">
                <span className="font-sans font-bold text-brand-300">{i.label}</span>
                {i.note && <span className="hidden text-sm text-ink-500 sm:block">{i.note}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function CtaBand() {
  return (
    <section className="section-pad pt-0">
      <div className="container-site">
        <div className="border border-ink-300 bg-ink-100 p-8 sm:p-10">
          <h2 className="text-2xl font-bold tracking-tight text-ink-950">Talk it over with a Kansas small business owner</h2>
          <p className="mt-3 max-w-2xl text-ink-700">
            DevForge ICT is a small studio in Wichita. The first call is free, and we will tell you plainly what you need and what you do not.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/contact" className="btn-primary">Book a free call</Link>
            <Link to="/faq" className="btn-secondary">Read the FAQ</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
