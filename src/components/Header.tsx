import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useLocation } from 'react-router';
import Logo from './Logo';
import { NAV_LINKS } from '../site';
import { CartLink } from '../cart';

// Contact gets the button instead of a plain link, so leave it out of the list.
const HEADER_LINKS = NAV_LINKS.filter(({ to }) => to !== '/contact');

export default function Header() {
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();

  // Close the mobile menu whenever the route changes.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (open) navRef.current?.querySelector<HTMLAnchorElement>('a')?.focus();
  }, [open]);

  function handleNavKeyDown(e: KeyboardEvent<HTMLElement>) {
    if (e.key === 'Escape') {
      setOpen(false);
      toggleRef.current?.focus();
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-ink-200 bg-ink-100">
      <div className="container-site flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        <Logo priority />

        <nav className="hidden items-center gap-5 xl:gap-7 lg:flex" aria-label="Primary">
          {HEADER_LINKS.map(({ to, label }) => (
            <Link key={to} to={to} className="nav-link inline-flex">
              {label}
            </Link>
          ))}
          <CartLink />
          <Link to="/contact" className="btn-primary">Contact</Link>
        </nav>

        <div className="flex items-center gap-2 lg:hidden">
          <Link to="/contact" className="btn-primary px-4 py-2 text-xs">Contact</Link>
          <button
            ref={toggleRef}
            type="button"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-ink-300 text-ink-700"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setOpen((o) => !o)}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <line x1="4" y1="7" x2="20" y2="7" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="17" x2="20" y2="17" />
            </svg>
          </button>
        </div>
      </div>

      <nav
        ref={navRef}
        id="mobile-nav"
        className={`${open ? '' : 'hidden '}border-t border-ink-100 bg-ink-100 px-4 py-4 lg:hidden`}
        aria-label="Mobile"
        inert={!open}
        onKeyDown={handleNavKeyDown}
      >
        <ul className="flex flex-col gap-1">
          {HEADER_LINKS.map(({ to, label }) => (
            <li key={to}>
              <Link to={to} className="nav-link flex px-3 py-2 hover:bg-ink-200">
                {label}
              </Link>
            </li>
          ))}
          <li className="pt-2">
            <Link to="/contact" className="btn-primary w-full">Contact</Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
