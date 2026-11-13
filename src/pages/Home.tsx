import { Link } from 'react-router';
import { AUDIENCES, LISTINGS, findCategory, listingPath } from '../data/bots';
import { GAMES, findGame, gamePath } from '../data/games';
import { GUIDES, guidePath } from '../data/seo/registry';

const BRIEF: [string, string][] = [
  ['Games', 'CS2 · LoL · VAL · MR'],
  ['Built for', 'Players · Teams · Leagues'],
  ['Setup', 'Self-serve'],
  ['Support', 'Email, no calls'],
  ['Pricing', 'Posted up front'],
];

const ROLES: [string, string, string][] = [
  ['Players', 'Review your demos and VODs, find the habits costing you rounds, and fix one thing at a time.', 'coaching'],
  ['Teams', 'Scout the next opponent, prep your picks and keep scrims, rosters and notes in one place.', 'scouting'],
  ['Leagues', 'Answer rules and sign-up questions automatically and stop being online all night.', 'league'],
];

const STEPS = [
  ['Pick your game', 'Choose CS2, League of Legends, VALORANT or Marvel Rivals and see what is built for it.'],
  ['Try it first', 'Open a live demo or start on a free plan. Check it on your own games before you commit.'],
  ['Deploy and play', 'Switch it on and get back to the game. No sales calls, no waiting on anyone.'],
];

export default function Home() {
  return (
    <>
      <section className="band-navy" aria-labelledby="hero-heading">
        <div className="container-site grid gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-5 lg:px-8">
          <div className="lg:col-span-3">
            <p className="mono-label text-signal-400">Competitive PvP · Self-serve AI tools</p>
            <h1 id="hero-heading" className="mt-4 text-5xl font-bold leading-none tracking-tight text-white sm:text-6xl lg:text-7xl">
              Your edge, <span className="text-signal-400">automated.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-ink-800">
              AI bots built for competitive CS2, League of Legends, VALORANT and Marvel Rivals. Tuned to your game and your crowd, from strict competitive leagues to relaxed casual communities. Sold by subscription, no calls.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/bots" className="btn-primary">See the bots</Link>
              <Link to="/contact?topic=access" className="btn-secondary">Request early access</Link>
            </div>
          </div>
          <div className="hud p-6 lg:col-span-2">
            <h2 className="font-sans text-base font-bold tracking-widest text-brand-300">Match brief</h2>
            <dl className="mt-3">
              {BRIEF.map(([k, v]) => (
                <div key={k} className="hud-row"><dt className="hud-key">{k}</dt><dd className="hud-val">{v}</dd></div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="section-pad" aria-labelledby="games-h">
        <div className="container-site">
          <h2 id="games-h" className="text-3xl font-bold tracking-tight text-ink-950">Select your game</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {GAMES.map((g) => (
              <li key={g.slug}>
                <Link to={gamePath(g.slug)} className="card block h-full">
                  <span className="tag tag-hot">{g.short}</span>
                  <h3 className="mt-3 text-xl font-bold text-ink-950">{g.name}</h3>
                  <p className="mt-1 text-sm text-ink-600">{g.format}</p>
                  <span className="mt-4 inline-block font-sans text-sm font-bold uppercase tracking-widest text-brand-300">View tools &rarr;</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section-pad pt-0" aria-labelledby="roles-h">
        <div className="container-site">
          <h2 id="roles-h" className="text-3xl font-bold tracking-tight text-ink-950">Built for your role</h2>
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {ROLES.map(([t, b, cat]) => (
              <li key={t}>
                <Link to={`/bots#${cat}`} className="card block h-full">
                  <h3 className="text-xl font-bold text-ink-950">{t}</h3>
                  <p className="mt-2 text-ink-700">{b}</p>
                  <span className="mt-4 inline-block font-sans text-sm font-bold uppercase tracking-widest text-brand-300">{findCategory(cat)?.name} &rarr;</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section-pad pt-0" aria-labelledby="aud-h">
        <div className="container-site">
          <h2 id="aud-h" className="text-3xl font-bold tracking-tight text-ink-950">Competitive or casual, tuned to your game</h2>
          <p className="mt-3 max-w-2xl text-ink-700">Every bot is tuned to one game and one kind of community, so it speaks the way your players expect.</p>
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {AUDIENCES.map((a) => (
              <li key={a.slug} className="card">
                <span className="tag tag-cool">{a.name}</span>
                <p className="mt-3 text-ink-700">{a.blurb}</p>
                <p className="mt-4 flex flex-wrap gap-2">
                  {GAMES.map((g) => (
                    <Link key={g.slug} to={`/bots/${g.slug}-${a.slug === 'competitive' ? 'league-desk' : 'community-guide'}`} className="tag hover:border-brand-300 hover:text-brand-200">{g.short}</Link>
                  ))}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section-pad pt-0" aria-labelledby="feat-h">
        <div className="container-site">
          <h2 id="feat-h" className="text-3xl font-bold tracking-tight text-ink-950">Featured loadout</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {LISTINGS.filter((l) => l.status !== 'Coming soon').map((l) => (
              <Link key={l.slug} to={listingPath(l.slug)} className="card block">
                <span className="font-mono text-xs font-bold tracking-widest text-signal-400">{l.part}</span>
                <h3 className="mt-2 text-xl font-bold text-ink-950">{l.name}</h3>
                <p className="mt-1 text-sm text-ink-600">{findCategory(l.category)?.name}</p>
                <p className="mt-3 flex flex-wrap gap-1.5"><span className="tag tag-hot">{l.status}</span>{l.games.map((g) => <span key={g} className="tag">{findGame(g)?.short}</span>)}{l.audience !== 'all' && <span className="tag tag-cool">{l.audience}</span>}</p>
                <p className="mt-3 text-sm text-ink-700">{l.lede}</p>
              </Link>
            ))}
          </div>
          <p className="mt-6 text-ink-700">See every bot, by category, on the <Link to="/bots" className="text-link">bots page</Link>.</p>
        </div>
      </section>

      <section className="section-pad pt-0" aria-labelledby="how-h">
        <div className="container-site">
          <h2 id="how-h" className="text-3xl font-bold tracking-tight text-ink-950">Queue up in three steps</h2>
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

      <section className="section-pad pt-0" aria-labelledby="learn-h">
        <div className="container-site">
          <h2 id="learn-h" className="text-3xl font-bold tracking-tight text-ink-950">Field manuals</h2>
          <ul className="mt-6 divide-y divide-ink-300 border-y border-ink-300">
            {GUIDES.map((g) => (
              <li key={g.slug}>
                <Link to={guidePath(g.slug)} className="block py-4 font-sans text-lg font-bold uppercase tracking-wide text-brand-300 hover:bg-ink-100">{g.h1}</Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
