import { Link } from 'react-router';
import Logo from './Logo';
import { EMAIL } from '../site';
import { CATEGORIES, LISTINGS, listingPath } from '../data/bots';
import { GUIDES, guidePath } from '../data/seo/registry';
import { GAMES, gamePath } from '../data/games';

const Col = ({ title, items }: { title: string; items: { to: string; label: string }[] }) => (
  <nav aria-label={title}>
    <h2 className="font-sans text-sm font-bold text-white">{title}</h2>
    <ul className="mt-3 space-y-2 text-sm">
      {items.map(({ to, label }) => (
        <li key={to}><Link to={to} className="footer-link-light">{label}</Link></li>
      ))}
    </ul>
  </nav>
);

export default function Footer() {
  return (
    <footer className="band-navy mt-12 py-14 sm:mt-16">
      <div className="container-site px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3 lg:col-span-1">
            <Logo dark />
            <p className="text-sm text-ink-700">AI tools for competitive players and leagues. Self-serve, no calls, based online and serving everyone in the US.</p>
            <p className="text-sm"><a href={`mailto:${EMAIL}`} className="footer-link-light">{EMAIL}</a></p>
          </div>
          <Col title="Games" items={GAMES.map((g) => ({ to: gamePath(g.slug), label: g.name }))} />
          <Col title="Bots" items={[...CATEGORIES.map((c) => ({ to: `/bots#${c.slug}`, label: c.name })), { to: '/bots', label: 'All bots' }]} />
                    <Col title="Learn" items={[...GUIDES.map((g) => ({ to: guidePath(g.slug), label: g.h1 })), ...LISTINGS.map((l) => ({ to: listingPath(l.slug), label: l.name })), { to: '/faq', label: 'FAQ' }]} />
        </div>
        <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 border-t border-ink-200 pt-6 text-sm">
          <Link to="/guides" className="footer-link-light">Guides</Link>
          <Link to="/faq" className="footer-link-light">FAQ</Link>
          <Link to="/contact" className="footer-link-light">Support</Link>
          <Link to="/terms" className="footer-link-light">Terms</Link>
          <Link to="/privacy" className="footer-link-light">Privacy</Link>
        </div>
        <p className="mt-4 text-sm text-ink-700">&copy; <time dateTime="2026">2026</time> Circuit11.</p>
        <p className="mt-2 max-w-3xl text-xs text-ink-600">
          Circuit11 is an independent company and is not affiliated with, endorsed by or sponsored by Valve Corporation, Riot Games, NetEase Games or Marvel.
          Counter-Strike, League of Legends, VALORANT and Marvel Rivals and their names and marks belong to their owners.
        </p>
      </div>
    </footer>
  );
}
