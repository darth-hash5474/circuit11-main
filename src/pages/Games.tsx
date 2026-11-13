import { Link, useParams } from 'react-router';
import NotFound from './NotFound';
import { ListingCard } from './Bots';
import { CtaBand, FaqList, PageHeader } from '../components/Parts';
import { GAMES, findGame, gamePath } from '../data/games';
import { AUDIENCES, LISTINGS } from '../data/bots';

const H2 = ({ children, id }: { children: React.ReactNode; id?: string }) => (
  <h2 id={id} className="text-2xl font-bold tracking-tight text-ink-950 sm:text-3xl">{children}</h2>
);
const Bullets = ({ items }: { items: string[] }) => (
  <ul className="mt-4 list-disc space-y-2 pl-5 text-ink-700 marker:text-signal-400">
    {items.map((i) => <li key={i}>{i}</li>)}
  </ul>
);

export function GamesHub() {
  return (
    <>
      <PageHeader
        trail={[['Home', '/'], ['Games']]}
        h1="Pick your game"
        lede="Circuit11 covers four competitive PvP games. Choose yours to see what AI can do for players, teams and leagues."
      />
      <section className="section-pad" aria-labelledby="games-h">
        <div className="container-site">
          <h2 id="games-h" className="sr-only">Games</h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {GAMES.map((g) => (
              <li key={g.slug}>
                <Link to={gamePath(g.slug)} className="card block h-full">
                  <span className="tag tag-hot">{g.short}</span>
                  <h3 className="mt-3 text-2xl font-bold text-ink-950">{g.name}</h3>
                  <p className="mt-1 text-sm text-ink-600">{g.format} · {g.publisher}</p>
                  <p className="mt-3 text-ink-700">{g.lede}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <CtaBand />
    </>
  );
}

export function GamePage() {
  const g = findGame(useParams().slug);
  if (!g) return <NotFound />;
  const listings = LISTINGS.filter((l) => l.games.includes(g.slug));
  return (
    <>
      <PageHeader trail={[['Home', '/'], ['Games', '/games'], [g.name]]} h1={g.h1} lede={g.lede} />
      <section className="section-pad" aria-labelledby="game-players-h">
        <div className="container-site grid gap-10 lg:grid-cols-2">
          <div>
            <span className="tag">For players and teams</span>
            <H2 id="game-players-h">What players want help with</H2>
            <Bullets items={g.players} />
          </div>
          <div>
            <span className="tag">For leagues and communities</span>
            <H2>What organizers deal with</H2>
            <Bullets items={g.leagues} />
          </div>
        </div>
      </section>
      <section className="section-pad pt-0" aria-labelledby="game-honest-h">
        <div className="container-site max-w-3xl">
          <div className="hud p-6">
            <h2 id="game-honest-h" className="text-xl font-bold text-ink-950">Straight talk</h2>
            <p className="mt-3 text-ink-700">{g.limits}</p>
          </div>
        </div>
      </section>
      <section className="section-pad pt-0" aria-labelledby="game-tools-h">
        <div className="container-site space-y-10">
          <H2 id="game-tools-h">{g.short} bots and tools</H2>
          {AUDIENCES.map((a) => {
            const items = listings.filter((l) => l.audience === a.slug);
            if (!items.length) return null;
            return (
              <div key={a.slug}>
                <h3 className="text-xl font-bold text-ink-950"><span className="tag tag-cool mr-2">{a.name}</span>{a.blurb}</h3>
                <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((l) => <ListingCard key={l.slug} l={l} />)}</ul>
              </div>
            );
          })}
          {listings.some((l) => l.audience === 'all') && (
            <div>
              <h3 className="text-xl font-bold text-ink-950">Works for any {g.short} community</h3>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{listings.filter((l) => l.audience === 'all').map((l) => <ListingCard key={l.slug} l={l} />)}</ul>
            </div>
          )}
        </div>
      </section>
      <FaqList faqs={g.faqs} />
      <CtaBand />
    </>
  );
}
