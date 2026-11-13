import { Link } from 'react-router';
import { DESKFLYAI_DEMOS_URL, DESKFLYAI_URL } from '../site';
import { GAMES, gamePath } from '../data/games';

// Circuit11 AI: our own AI assistant software, and the engine under the game bots. Keep every claim here in line
// with what ai.circuit11.com actually does today. If a feature isn't built, it goes in NOT_YET, never in WORKS_TODAY.

const PROBLEMS = [
  {
    title: 'The same five questions, every week',
    body: '"What time is my match?" "Can I use a sub?" "How do I sign up?" Every one pulls an organizer away from running the league.',
  },
  {
    title: 'Players who ask at 2 AM',
    body: "Casual and competitive players play on their own schedule. If nobody can answer a quick rules question when it comes up, they guess, or they leave.",
  },
  {
    title: 'No staff, just you',
    body: 'Most leagues and communities run on volunteers and one tired admin. An assistant that handles the repeats keeps the moderators for the moments that need a human.',
  },
];

const STEPS = [
  {
    title: 'Pick its job',
    body: 'Rules desk for a league, new-player guide for a community, or an internal FAQ for your own team.',
  },
  {
    title: 'Teach it your rules',
    body: 'Paste in your rules, schedule, sign-up steps and policies. Plain language. Nothing to install.',
  },
  {
    title: 'Test drive it',
    body: 'Chat with it the way a player would before anyone else sees it. If an answer is off, fix it right there.',
  },
  {
    title: 'Put it on your site',
    body: 'Paste one line and a chat bubble shows up. No site? Share a link or a QR code instead.',
  },
];

const WORKS_TODAY = [
  'Answers questions using only the information you give it, and says "I\'m not sure" instead of guessing',
  'Always tells people it\'s an AI, with a "Talk to a person" button in every chat',
  'Hands tricky topics (disputes, penalties, refunds, anything sensitive) to you with a short summary and an email alert',
  'Lets people leave a message, then drafts a reply you approve before anything is sent',
  'Shows you what people are asking, and which questions it couldn\'t answer',
  'Built-in message allowances and spending caps, so there are no surprise bills',
];

const NOT_YET = [
  'Booking straight into your calendar (it collects requests and passes them to you)',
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
      <section className="band-navy" aria-labelledby="ai-heading">
        <div className="container-site px-4 py-14 text-center sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-3xl">
            <span className="tag tag-hot">Our software · Early access</span>
            <h1 id="ai-heading" className="mt-4 text-4xl font-bold tracking-tight text-white sm:text-6xl">
              Let your bot answer the easy questions.
            </h1>
            <p className="mt-6 text-xl text-ink-800">
              <strong>Circuit11 AI</strong> is the AI assistant under every Circuit11 game bot, built and run by Circuit11.
              It answers your players' everyday questions from the rules and info you give it, day or night, and hands anything tricky
              to a real person: you.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <a href={DESKFLYAI_URL} target="_blank" rel="noopener" className="btn-primary">Build one free</a>
              <a href={DESKFLYAI_DEMOS_URL} target="_blank" rel="noopener" className="btn-secondary">Try a live demo</a>
            </div>
            <p className="mt-4 text-sm text-ink-700">Free to build, test, and put on your site. No credit card.</p>
          </div>
        </div>
      </section>

      {/* Straight talk: it's a work in progress */}
      <section className="section-pad" aria-labelledby="wip-heading">
        <div className="container-site">
          <div className="hud mx-auto max-w-3xl p-6 sm:p-8">
            <h2 id="wip-heading" className="text-2xl font-bold tracking-tight text-ink-950">Straight talk: it's still being built</h2>
            <p className="mt-3 text-lg text-ink-700">
              We'd rather tell you up front than have you find out later. Circuit11 AI works today, and real communities can use it,
              but it's early. We're adding features and fixing rough edges every week, and some things you might expect from an AI
              assistant aren't ready yet. We list exactly what it can and can't do below, and we'll never sell you a feature that
              doesn't exist.
            </p>
            <p className="mt-3 text-lg text-ink-700">
              The game-specific bots (competitive and casual, for each game) are built on it and are coming soon. Until they launch,
              you can build your own on Circuit11 AI today.
            </p>
          </div>
        </div>
      </section>

      {/* The problem */}
      <section className="section-pad pt-0" aria-labelledby="problem-heading">
        <div className="container-site">
          <div className="mx-auto max-w-2xl text-center">
            <h2 id="problem-heading" className="text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl">The problem it solves</h2>
            <p className="mt-4 text-lg text-ink-700">It isn't about having the latest gadget. It's about the hours you lose to questions the rulebook already answers.</p>
          </div>
          <div className="mx-auto mt-10 grid max-w-5xl gap-6 md:grid-cols-3">
            {PROBLEMS.map(({ title, body }) => (
              <div key={title} className="card">
                <h3 className="text-xl font-bold text-ink-900">{title}</h3>
                <p className="mt-2 text-ink-700">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="section-pad pt-0" aria-labelledby="steps-heading">
        <div className="container-site">
          <div className="mx-auto max-w-2xl text-center">
            <h2 id="steps-heading" className="text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl">Live in four steps</h2>
            <p className="mt-4 text-lg text-ink-700">All in your web browser. If you can fill out a form, you can set it up.</p>
          </div>
          <ol className="mx-auto mt-10 grid max-w-5xl gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ title, body }, i) => (
              <li key={title} className="card">
                <span className="flex h-10 w-10 items-center justify-center bg-signal-400 font-sans text-lg font-bold text-[#1a0604]" aria-hidden="true">{i + 1}</span>
                <h3 className="mt-4 text-lg font-bold text-ink-900">{title}</h3>
                <p className="mt-1 text-ink-700">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* What works today vs. what's coming */}
      <section className="section-pad pt-0" aria-labelledby="status-heading">
        <div className="container-site">
          <div className="mx-auto max-w-2xl text-center">
            <h2 id="status-heading" className="text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl">What it does today, and what it doesn't yet</h2>
            <p className="mt-4 text-lg text-ink-700">No fine print. This is the honest list.</p>
          </div>
          <div className="mx-auto mt-10 grid max-w-5xl gap-6 md:grid-cols-2">
            <div className="card">
              <h3 className="text-xl font-bold text-ink-900">Working today</h3>
              <ul className="mt-4 space-y-3 text-ink-700">
                {WORKS_TODAY.map((item) => (
                  <li key={item} className="flex gap-2"><Check /> {item}</li>
                ))}
              </ul>
            </div>
            <div className="card">
              <h3 className="text-xl font-bold text-ink-900">Still on the workbench</h3>
              <ul className="mt-4 space-y-3 text-ink-700">
                {NOT_YET.map((item) => (
                  <li key={item} className="flex gap-2"><Pending /> {item}</li>
                ))}
              </ul>
              <p className="mt-5 text-sm text-ink-600">
                Want one of these? Join the waitlist inside Circuit11 AI, or send us a note. Real requests decide what gets built next.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Games */}
      <section className="section-pad pt-0" aria-labelledby="fit-heading">
        <div className="container-site">
          <div className="mx-auto max-w-3xl">
            <h2 id="fit-heading" className="text-center text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl">Works on any site, tuned for your game</h2>
            <p className="mt-4 text-center text-lg text-ink-700">
              Circuit11 AI works on most websites, including Wix, Squarespace, WordPress and Shopify, by pasting one line. Pick your game to see its bots.
            </p>
            <p className="mt-6 flex flex-wrap justify-center gap-2">
              {GAMES.map((g) => <Link key={g.slug} to={gamePath(g.slug)} className="tag hover:border-brand-300 hover:text-brand-200">{g.name}</Link>)}
            </p>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section-pad pt-0" aria-labelledby="ai-cta-heading">
        <div className="container-site">
          <div className="hud mx-auto max-w-2xl p-8 text-center sm:p-12">
            <h2 id="ai-cta-heading" className="text-2xl font-bold tracking-tight text-ink-950 sm:text-3xl">See if it fits your community</h2>
            <p className="mt-4 text-lg text-ink-700">
              The fastest way to find out is to try it. Building one is free, and you can test it as long as you like before a player ever sees it.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <a href={DESKFLYAI_URL} target="_blank" rel="noopener" className="btn-primary">Build one free</a>
              <Link to="/contact" className="btn-secondary">Ask a question</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
