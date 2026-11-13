import { Link } from 'react-router';

export default function Logo({ priority = false, dark = false }: { priority?: boolean; dark?: boolean }) {
  return (
    <Link
      to="/"
      className="flex items-center gap-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-400"
      aria-label="Circuit11, home"
    >
      <img
        src="/assets/logo.svg"
        alt=""
        width="36"
        height="36"
        className="h-9 w-9"
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : undefined}
      />
      <span className={`font-sans text-xl font-bold uppercase tracking-wider ${dark ? 'text-white' : 'text-ink-950'}`}>
        Circuit<span className={dark ? 'text-signal-400' : 'text-signal-400'}>11</span>
      </span>
    </Link>
  );
}
