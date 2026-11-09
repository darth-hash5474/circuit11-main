import { Link } from 'react-router';
import Logo from './Logo';
import { NAV_LINKS } from '../site';

export default function Footer() {
  return (
    <footer className="band-navy mt-12 border-t border-brand-900 py-14 sm:mt-16">
      <div className="container-site px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-8 sm:flex-row sm:items-center">
          <div className="space-y-3">
            <Logo dark />
            <p className="mono-label text-brand-300">// Wichita, KS &middot; The Air Capital</p>
          </div>
          <nav aria-label="Footer">
            <ul className="flex flex-wrap items-center gap-6 text-sm">
              {NAV_LINKS.map(({ to, label }) => (
                <li key={to}>
                  <Link to={to} className="footer-link-light">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <p className="mt-10 border-t border-ink-800 pt-6 text-sm text-ink-300">
          &copy; <time dateTime="2026">2026</time> DevForge ICT. Websites, web apps &amp; software, made in Wichita.
        </p>
      </div>
    </footer>
  );
}
