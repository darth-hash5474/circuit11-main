import { Link } from 'react-router';
import { CtaBand, PageHeader } from '../components/Parts';
import { AREA, HOW_I_WORK } from '../data/services';
import { EMAIL } from '../site';

export default function About() {
  return (
    <>
      <PageHeader
        trail={[['Home', '/'], ['About']]}
        h1="A one-person web and software business in Wichita"
        lede="Circuit11 is run by me, Gavin. I build websites and small tools for Kansas businesses, and I keep them running."
      />

      <section className="section-pad" aria-labelledby="who-h">
        <div className="container-site max-w-3xl space-y-4 text-lg leading-relaxed text-ink-700">
          <h2 id="who-h" className="text-3xl font-bold tracking-tight text-ink-950">Who you will be working with</h2>
          <p>
            When you contact Circuit11, you are talking to the person who does the work. There is no sales team and no hand-off. I answer your emails, I look at your site, and I make the changes.
          </p>
          <p>
            I work remotely from {AREA}, by email, phone or video call, whichever you prefer. Most of what I do is the quiet part of running a website: keeping it updated, backed up, watched and fixed, so you do not have to think about it.
          </p>
        </div>
      </section>

      <section className="section-pad pt-0" aria-labelledby="work-h">
        <div className="container-site max-w-3xl">
          <h2 id="work-h" className="text-3xl font-bold tracking-tight text-ink-950">Work I am doing now</h2>
          <article className="card mt-6">
            <span className="tag tag-cool">Client</span>
            <h3 className="mt-3 text-xl font-bold text-ink-950">Kiowa Gun Club</h3>
            <p className="mt-2 text-ink-700">
              I built the club&rsquo;s website and, since August 2026, I look after it and its day-to-day IT. It is the kind of work I offer every client: a real site, kept working for real members.
            </p>
            <a href="https://kiowagunclub.org" target="_blank" rel="noopener" className="mt-4 inline-block font-mono text-sm uppercase tracking-wider text-brand-300 hover:text-brand-200">
              Visit kiowagunclub.org &rarr;
            </a>
          </article>
        </div>
      </section>

      <section className="section-pad pt-0" aria-labelledby="bg-h">
        <div className="container-site max-w-3xl">
          <h2 id="bg-h" className="text-3xl font-bold tracking-tight text-ink-950">Background</h2>
          <ul className="mt-6 space-y-3 text-ink-700">
            <li className="flex gap-2"><span className="mt-0.5 shrink-0 text-brand-300" aria-hidden="true">&#10003;</span><span>Trained in IT support through the Google IT Support Professional Certificate, and studying for CompTIA Network+.</span></li>
            <li className="flex gap-2"><span className="mt-0.5 shrink-0 text-brand-300" aria-hidden="true">&#10003;</span><span>Studied agricultural mechanics at Barton Community College, so farm and shop businesses are familiar ground.</span></li>
            <li className="flex gap-2"><span className="mt-0.5 shrink-0 text-brand-300" aria-hidden="true">&#10003;</span><span>Comfortable with websites, small custom software, networks and testing, and I try to explain each in plain words.</span></li>
          </ul>
        </div>
      </section>

      <section className="section-pad pt-0" aria-labelledby="how-h">
        <div className="container-site">
          <h2 id="how-h" className="text-3xl font-bold tracking-tight text-ink-950">How I work</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {HOW_I_WORK.map(([t, b]) => (
              <li key={t} className="card">
                <h3 className="text-lg font-bold text-ink-950">{t}</h3>
                <p className="mt-2 text-sm text-ink-700">{b}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-ink-700">
            Questions first? Email <a href={`mailto:${EMAIL}`} className="text-link">{EMAIL}</a> or use the <Link to="/contact" className="text-link">contact form</Link>. If you would rather talk, say so and we will set up a call.
          </p>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
