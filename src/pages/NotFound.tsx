import { Link, useLocation } from 'react-router';

// The 404 page: a tactical-shooter "out of bounds" screen. Every line here is flavor, nothing is a promise about the site.
export default function NotFound() {
  const { pathname } = useLocation();
  const shown = pathname.length > 48 ? `${pathname.slice(0, 45)}...` : pathname;

  return (
    <>
      <div className="mb-8 text-signal-400" aria-hidden="true">
        <svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160" fill="none" className="mx-auto">
          {/* scope ring and crosshair with a gap in the middle */}
          <circle cx="80" cy="80" r="62" stroke="currentColor" strokeWidth="2.5" opacity="0.9" />
          <circle cx="80" cy="80" r="44" stroke="currentColor" strokeWidth="1.5" opacity="0.35" strokeDasharray="3 6" />
          <path d="M80 8v46M80 106v46M8 80h46M106 80h46" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="80" cy="80" r="3" fill="currentColor" />
          {/* range ticks */}
          <path d="M80 62v5M80 93v5M62 80h5M93 80h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
        </svg>
      </div>

      <p className="mono-label text-signal-400">Error 404 · Callout not found</p>
      <h1 id="not-found-heading" className="mt-3 text-4xl font-bold tracking-tight text-ink-950 sm:text-6xl">
        Out of bounds
      </h1>

      <p className="mt-4 text-lg leading-relaxed text-ink-600">
        You pushed past the edge of the map. That page doesn't exist, or it rotated out of the pool.
      </p>

      <div className="hud mx-auto mt-8 max-w-md p-5 text-left">
        <div className="hud-row">
          <span className="hud-key">Status</span>
          <span className="hud-val">Out of bounds</span>
        </div>
        <div className="hud-row">
          <span className="hud-key">Position</span>
          <span className="hud-val break-all">{shown}</span>
        </div>
        <div className="hud-row border-b-0">
          <span className="hud-key">Fix</span>
          <span className="hud-val">Respawn</span>
        </div>
      </div>

      <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        <Link to="/" className="btn-primary w-full sm:w-auto">Respawn at home</Link>
        <Link to="/bots" className="btn-secondary w-full sm:w-auto">Check the loadout</Link>
        <Link to="/contact" className="btn-secondary w-full sm:w-auto">Call it in</Link>
      </div>
    </>
  );
}
