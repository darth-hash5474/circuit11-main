import { Link } from 'react-router';
import { CtaBand, FaqList, PageHeader } from '../components/Parts';
import { FAQS } from '../data/faqs';
import { ALL_PLANS_INCLUDE, PLANS, PROJECTS, usd } from '../data/services';

// The questions that matter most when someone is choosing: shown again under the plans.
const PLAN_FAQ_QUESTIONS = [
  'Do I have to move my website to you?',
  'Is there a contract? How do I cancel?',
  'What happens if my site goes down?',
  'How do I pay?',
];

export default function Plans() {
  const faqs = FAQS.filter((f) => PLAN_FAQ_QUESTIONS.includes(f.question));
  return (
    <>
      <PageHeader
        trail={[['Home', '/'], ['Plans']]}
        h1="Website care plans, with the price posted"
        lede="Pick the level of care that fits your site. Every plan is month to month, you own everything, and the price you see is the price you pay."
      />

      <section className="section-pad" aria-labelledby="care-h">
        <div className="container-site">
          <h2 id="care-h" className="text-3xl font-bold tracking-tight text-ink-950">Care plans</h2>
          <ul className="mt-8 grid gap-4 lg:grid-cols-3">
            {PLANS.map((p) => (
              <li key={p.slug} id={p.slug}>
                <article className="card flex h-full flex-col" aria-labelledby={`${p.slug}-h`}>
                  <div>
                    {p.featured && <span className="tag tag-hot">Most popular</span>}
                    <h3 id={`${p.slug}-h`} className="mt-3 text-2xl font-bold text-ink-950">{p.name}</h3>
                    <p className="mt-2 font-mono text-3xl font-bold text-brand-200">
                      {usd(p.monthly)}<span className="text-base font-semibold text-ink-600"> / month</span>
                    </p>
                    <p className="mt-3 text-ink-700">{p.tagline}</p>
                    <p className="mt-2 text-sm text-ink-600">Best for: {p.fit}</p>
                  </div>
                  <ul className="mt-5 flex-1 space-y-2 border-t border-ink-300 pt-5 text-sm text-ink-700">
                    {p.includes.map((line) => (
                      <li key={line} className="flex gap-2">
                        <span className="mt-0.5 shrink-0 text-brand-300" aria-hidden="true">&#10003;</span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    to={`/contact?topic=care&plan=${p.slug}`}
                    className={`${p.featured ? 'btn-primary' : 'btn-secondary'} mt-6 w-full`}
                    aria-label={`Ask about ${p.name}, ${usd(p.monthly)} a month`}
                  >
                    Ask about {p.name}
                  </Link>
                </article>
              </li>
            ))}
          </ul>

          <div className="hud mt-8 p-6">
            <h3 className="text-xl font-bold text-ink-950">In every plan</h3>
            <ul className="mt-3 space-y-2 text-ink-700">
              {ALL_PLANS_INCLUDE.map((line) => (
                <li key={line} className="flex gap-2">
                  <span className="mt-0.5 shrink-0 text-brand-300" aria-hidden="true">&#10003;</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="section-pad pt-0" aria-labelledby="projects-h">
        <div className="container-site">
          <h2 id="projects-h" className="text-3xl font-bold tracking-tight text-ink-950">Projects</h2>
          <p className="mt-3 max-w-2xl text-ink-700">For work that is bigger than a monthly change. Each one is quoted in writing after a short conversation, so you know the price and what it covers before anything starts.</p>
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {PROJECTS.map((o) => (
              <li key={o.id} id={o.id}>
                <article className="card flex h-full flex-col" aria-labelledby={`${o.id}-h`}>
                  <h3 id={`${o.id}-h`} className="text-2xl font-bold text-ink-950">{o.title}</h3>
                  <p className="mt-3 text-ink-700">{o.blurb}</p>
                  <ul className="mt-5 flex-1 space-y-2 border-t border-ink-300 pt-5 text-sm text-ink-700">
                    {o.points.map((line) => (
                      <li key={line} className="flex gap-2">
                        <span className="mt-0.5 shrink-0 text-brand-300" aria-hidden="true">&#10003;</span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-5 font-mono text-sm font-semibold text-brand-200">{o.price}</p>
                  <Link to={`/contact?topic=${o.topic}`} className="btn-secondary mt-4 w-full">{o.cta}</Link>
                </article>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <FaqList faqs={faqs} heading="Before you choose" />
      <CtaBand />
    </>
  );
}
