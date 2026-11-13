import { Link, useParams } from 'react-router';
import NotFound from './NotFound';
import { AddToCart } from '../cart';
import { CtaBand, FaqList, PageHeader } from '../components/Parts';
import { CATEGORIES, LISTINGS, SHOP_OPEN, findCategory, listingPath, type Listing } from '../data/bots';
import { GAMES, findGame, gamePath } from '../data/games';

const Part = ({ children }: { children: string }) => (
  <span className="font-mono text-xs font-bold tracking-widest text-signal-400">{children}</span>
);
const H2 = ({ children, id }: { children: React.ReactNode; id?: string }) => (
  <h2 id={id} className="text-2xl font-bold tracking-tight text-ink-950 sm:text-3xl">{children}</h2>
);
const Bullets = ({ items }: { items: string[] }) => (
  <ul className="mt-4 list-disc space-y-2 pl-5 text-ink-700 marker:text-brand-300">
    {items.map((i) => <li key={i}>{i}</li>)}
  </ul>
);

export function ListingCard({ l }: { l: Listing }) {
  return (
    <li className="card p-0">
      <Link to={listingPath(l.slug)} className="block h-full p-5">
        <Part>{l.part}</Part>
        <h3 className="mt-2 text-lg font-bold text-ink-950">{l.name}</h3>
        <p className="mt-1 text-sm text-ink-600">By {l.maker} · {findCategory(l.category)?.name}</p>
        <p className="mt-3 flex flex-wrap gap-1.5">{l.games.map((g) => <span key={g} className="tag">{findGame(g)?.short}</span>)}{l.audience !== 'all' && <span className="tag tag-cool">{l.audience}</span>}</p>
        <p className="mt-3 text-sm text-ink-700">{l.lede}</p>
        <p className="mt-3 font-mono text-xs text-ink-600">{l.price ?? 'See listing for pricing'} · {l.status}</p>
      </Link>
    </li>
  );
}

export function BotsHub() {
  return (
    <>
      <PageHeader
        trail={[['Home', '/'], ['Bots']]}
        h1="Circuit11 bots"
        lede="AI bots for CS2, League of Legends, VALORANT and Marvel Rivals, all built and run by Circuit11. Every bot says plainly what it does, which game it supports and what it costs."
      />
      <nav className="container-site flex flex-wrap items-center gap-2 px-4 pt-8 sm:px-6 lg:px-8" aria-label="Games">
        <span className="mono-label text-ink-600">Games</span>
        {GAMES.map((g) => <Link key={g.slug} to={gamePath(g.slug)} className="tag hover:border-brand-300 hover:text-brand-200">{g.name}</Link>)}
      </nav>
      <p className="container-site px-4 pt-4 text-sm text-ink-600 sm:px-6 lg:px-8">
        Bots come in two flavors: <strong className="text-ink-800">competitive</strong> for leagues, tournaments and teams, and <strong className="text-ink-800">casual</strong> for clubs and open communities. Each is tuned to one game.
      </p>
      {CATEGORIES.map((c) => {
        const items = LISTINGS.filter((l) => l.category === c.slug);
        return (
          <section key={c.slug} id={c.slug} className="section-pad pt-10" aria-labelledby={`${c.slug}-h`}>
            <div className="container-site">
              <H2 id={`${c.slug}-h`}>{c.name}</H2>
              <p className="mt-2 max-w-2xl text-ink-700">{c.blurb}</p>
              {items.length > 0 ? (
                <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((l) => <ListingCard key={l.slug} l={l} />)}
                </ul>
              ) : (
                <p className="mt-6 border border-dashed border-ink-300 p-5 text-ink-700">
                  Nothing here yet.
                </p>
              )}
            </div>
          </section>
        );
      })}
      <CtaBand />
    </>
  );
}

export function ListingPage() {
  const l = LISTINGS.find((x) => x.slug === useParams().slug);
  if (!l) return <NotFound />;
  const cat = findCategory(l.category);
  const orderable = SHOP_OPEN && Boolean(l.priceCents || l.monthlyCents);
  return (
    <>
      <PageHeader trail={[['Home', '/'], ['Bots', '/bots'], [l.name]]} h1={l.h1} lede={l.lede} />
      <section className="section-pad" aria-labelledby="listing-does-h">
        <div className="container-site grid gap-10 lg:grid-cols-3">
          <div className="space-y-10 lg:col-span-2">
            <div>
              <Part>{l.part}</Part>
              <H2 id="listing-does-h">What it does</H2>
              <Bullets items={l.what} />
            </div>
            <div>
              <H2>Who it is for</H2>
              <Bullets items={l.bestFor} />
            </div>
          </div>
          <aside className="h-fit border border-ink-300 bg-ink-100 p-6" aria-label="About this bot">
            <Part>{l.part}</Part>
            <h2 className="mt-1 text-xl font-bold text-ink-950">{l.name}</h2>
            <p className="mt-1 text-sm text-ink-600">By {l.maker} · {cat?.name}</p>
            <p className="mt-3 flex flex-wrap gap-1.5"><span className="tag tag-hot">{l.status}</span>{l.games.map((g) => <span key={g} className="tag">{findGame(g)?.short}</span>)}{l.audience !== 'all' && <span className="tag tag-cool">{l.audience}</span>}</p>
            <p className="mt-4 font-mono text-sm text-ink-700">{[l.price, l.billing].filter(Boolean).join(' · ') || 'Pricing posted at launch'}</p>
            <AddToCart item={{ kind: 'listing', slug: l.slug }} />
            {!l.tryUrl && l.status === 'Coming soon' && (
              <Link to="/contact?topic=access" className="btn-primary mt-5 w-full">Request early access</Link>
            )}
            {l.tryUrl && !orderable && (
              <a href={l.tryUrl} target="_blank" rel="noopener" className="btn-primary mt-5 w-full ">{l.tryLabel ?? 'Try it'}</a>
            )}
            {l.demoUrl && <a href={l.demoUrl} target="_blank" rel="noopener" className="btn-secondary mt-3 w-full">Try a live demo</a>}
            {l.slug === 'circuit11-ai' && <Link to="/ai-assistant" className="text-link mt-4 block text-sm">Read the full details, including what is still being built</Link>}
          </aside>
        </div>
      </section>
      <FaqList faqs={l.faqs} />
      <CtaBand />
    </>
  );
}
