import { Link } from 'react-router';

export default function Logo({ priority = false, dark = false }: { priority?: boolean; dark?: boolean }) {
  return (
    <Link
      to="/"
      className="flex items-center gap-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500"
      aria-label="DevForge ICT, home"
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
      <span className={`font-sans text-lg font-bold tracking-tight ${dark ? 'text-white' : 'text-ink-950'}`}>
        DevForge <span className={dark ? 'text-signal-400' : 'text-brand-700'}>ICT</span>
      </span>
    </Link>
  );
}
