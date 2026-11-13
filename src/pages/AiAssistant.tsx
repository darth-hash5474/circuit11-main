import { Link } from 'react-router';
import { DESKFLYAI_DEMOS_URL, DESKFLYAI_URL } from '../site';

// Circuit11 AI: our own AI assistant software. Keep every claim here in line
// with what ai.circuit11.com actually does today. If a feature isn't built,
// it goes in NOT_YET, never in WORKS_TODAY.

const PROBLEMS = [
  {
    title: 'The same five questions, all day long',
    body: '"Are you open Saturday?" "Do you serve my area?" "How much for…?" Every one of them pulls you or your staff away from the work that actually pays.',
  },
  {
    title: 'Customers who show up after you close',
    body: "Plenty of people look you up at 9 PM. If they can't get a quick answer, a lot of them move on to the next name on Google.",
  },
  {
    title: 'No budget for a front-desk hire',
    body: 'A full-time person to answer messages is a big expense for a small shop. Most owners end up answering texts and emails at the dinner table instead.',
  },
];

const STEPS = [
  {
    title: 'Pick its job',
    body: 'Front desk questions, appointment requests, sales questions, or an internal FAQ for your own team.',
  },
  {
    title: 'Teach it your business',
    body: 'Paste in your hours, services, prices, policies, and FAQs. Plain language. Nothing to install.',
  },
  {
    title: 'Test drive it',
    body: 'Chat with it the way a customer would before anyone else sees it. If an answer is off, fix it right there.',
  },
  {
    title: 'Put it on your site',
    body: 'Paste one line and a chat bubble shows up. No website? Share a link or a QR code instead.',
  },
];

const WORKS_TODAY = [
  'Answers customer questions using only the information you give it, and says "I\'m not sure" instead of guessing',
  'Always tells customers it\'s an AI, with a "Talk to a person" button in every chat',
  'Hands tricky topics (refunds, pricing disputes, legal, medical) to you with a short summary and an email alert',
  'Lets customers leave a message, then drafts a reply you approve before anything is sent',
  'Shows you what customers are asking, and which questions it couldn\'t answer',
  'Built-in message allowances and spending caps, so there are no surprise bills',
];

const NOT_YET = [
  'Booking straight into your calendar (it collects appointment requests and passes them to you)',
  'Sending text messages',
  'Taking payments',
  'Connecting to your email inbox',
];

function Check() {
  return <span className="mt-0.5 shrink-0 font-bold text-brand-300" aria-hidden="true">✓</span>;
}

function Pending() {
  return <span className="mt-0.5 shrink-0 font-bold text-ink-600" aria-hidden="true">○</span>;
}

export default function AiAssistant() {
  return (
    <>
      {/* Intro */}
      <section className="section-pad" aria-labelledby="ai-heading">
        <div className="container-site">
          <div className="mx-auto max-w-3xl text-center">
            <span className="svc-eyebrow">Our Software &middot; Early Access</span>
            <h1 id="ai-heading" className="mt-4 text-3xl font-bold tracking-tight text-ink-950 sm:text-5xl">
              Let your website answer the easy questions.
            </h1>
            <p className="mt-6 text-xl text-ink-600">
              <strong>Circuit11 AI</strong> is an AI assistant for small-business websites, built and run by Circuit11 here in Wichita.
              It answers your customers' everyday questions from the information you give it, day or night, and hands anything tricky
              to a real person: you.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <a href={DESKFLYAI_URL} target="_blank" rel="noopener" className="btn-primary">Build One Free at Circuit11 AI.com</a>
              <a href={DESKFLYAI_DEMOS_URL} target="_blank" rel="noopener" className="btn-secondary">Try a Live Demo</a>
            </div>
            <p className="mt-4 text-sm text-ink-600">Free to build, test, and put on your website. No credit card.</p>
          </div>
        </div>
      </section>

      {/* Straight talk: it's a work in progress */}
      <section className="section-pad pt-0" aria-labelledby="wip-heading">
        <div className="container-site">
          <div className="mx-auto max-w-3xl rounded-3xl border-2 border-dashed border-brand-400 bg-ink-100 p-6 shadow-card sm:p-8">
            <h2 id="wip-heading" className="text-2xl font-bold tracking-tight text-ink-950">Straight talk: it's still being built</h2>
            <p className="mt-3 text-lg text-ink-600">
              We'd rather tell you up front than have you find out later. Circuit11 AI works today, and real businesses can use it,
              but it's early. We're adding features and fixing rough edges every week, and some things you might expect from an AI
              assistant aren't ready yet. We list exactly what it can and can't do below, and we'll never sell you a feature that
              doesn't exist.
            </p>
            <p className="mt-3 text-lg text-ink-600">
              The upside of getting in early: you're talking to the person who builds it. Your feedback goes straight onto the workbench.
            </p>
          </div>
        </div>
      </section>

      {/* The business problem */}
      <section className="section-pad svc-band-simple" aria-labelledby="problem-heading">
        <div className="container-site">
          <div className="mx-auto max-w-2xl text-center">
            <h2 id="problem-heading" className="text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl">The problem it solves</h2>
            <p className="mt-4 text-lg text-ink-600">It isn't about having the latest gadget. It's about the hours you lose to questions a website could answer.</p>
          </div>
          <div className="mx-auto mt-10 grid max-w-5xl gap-6 md:grid-cols-3">
            {PROBLEMS.map(({ title, body }) => (
              <div key={title} className="card">
                <h3 className="text-xl font-bold text-ink-900">{title}</h3>
                <p className="mt-2 text-lg text-ink-600">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="section-pad" aria-labelledby="steps-heading">
        <div className="container-site">
          <div className="mx-auto max-w-2xl text-center">
            <h2 id="steps-heading" className="text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl">On your website in four steps</h2>
            <p className="mt-4 text-lg text-ink-600">All in your web browser. If you can fill out a form, you can set it up.</p>
          </div>
          <ol className="mx-auto mt-10 grid max-w-5xl gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ title, body }, i) => (
              <li key={title} className="card">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 font-bold text-white" aria-hidden="true">{i + 1}</span>
                <h3 className="mt-4 text-lg font-bold text-ink-900">{title}</h3>
                <p className="mt-1 text-ink-600">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* What works today vs. what's coming */}
      <section className="section-pad svc-band-multi" aria-labelledby="status-heading">
        <div className="container-site">
          <div className="mx-auto max-w-2xl text-center">
            <h2 id="status-heading" className="text-3xl font-bold tracking-tight text-white sm:text-4xl">What it does today, and what it doesn't yet</h2>
            <p className="mt-4 text-lg text-ink-800">No fine print. This is the honest list.</p>
          </div>
          <div className="mx-auto mt-10 grid max-w-5xl gap-6 md:grid-cols-2">
            <div className="card">
              <h3 className="text-xl font-bold text-ink-900">Working today</h3>
              <ul className="mt-4 space-y-3 text-ink-600">
                {WORKS_TODAY.map((item) => (
                  <li key={item} className="flex gap-2"><Check /> {item}</li>
                ))}
              </ul>
            </div>
            <div className="card">
              <h3 className="text-xl font-bold text-ink-900">Still on the workbench</h3>
              <ul className="mt-4 space-y-3 text-ink-600">
                {NOT_YET.map((item) => (
                  <li key={item} className="flex gap-2"><Pending /> {item}</li>
                ))}
              </ul>
              <p className="mt-5 text-sm text-ink-600">
                Want one of these? Join the waitlist inside Circuit11 AI, or tell us on a Zoom call. Real requests decide what gets built next.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How it fits with the rest of the studio */}
      <section className="section-pad" aria-labelledby="fit-heading">
        <div className="container-site">
          <div className="mx-auto max-w-3xl">
            <h2 id="fit-heading" className="text-center text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl">Use it on its own, or with a site we build</h2>
            <div className="mt-10 grid gap-6 sm:grid-cols-2">
              <div className="card">
                <h3 className="text-xl font-bold text-ink-900">Already have a website?</h3>
                <p className="mt-2 text-lg text-ink-600">
                  Circuit11 AI works on most sites, including Wix, Squarespace, WordPress, and Shopify. Sign up, build it yourself, and
                  paste one line. You don't need to hire us for anything.
                </p>
              </div>
              <div className="card">
                <h3 className="text-xl font-bold text-ink-900">Getting a site built with us?</h3>
                <p className="mt-2 text-lg text-ink-600">
                  Just ask, and we'll put it on your new site as part of the build.
                  You keep full control of what it says.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section-pad pt-0" aria-labelledby="ai-cta-heading">
        <div className="container-site">
          <div className="mx-auto max-w-2xl rounded-3xl border border-brand-700 bg-brand-900/50 p-8 text-center sm:p-12">
            <h2 id="ai-cta-heading" className="text-2xl font-bold tracking-tight text-ink-950 sm:text-3xl">See if it fits your business</h2>
            <p className="mt-4 text-lg text-ink-600">
              The fastest way to find out is to try it. Building one is free, and you can test it as long as you like before a customer ever sees it.
              Rather talk it through first? Send us a note and we'll set up a quick Zoom call.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <a href={DESKFLYAI_URL} target="_blank" rel="noopener" className="btn-primary">Build One Free</a>
              <Link to="/contact" className="btn-secondary">Ask Us a Question</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
