import { Link } from 'react-router';

export default function Logo({ priority = false, dark = false }: { priority?: boolean; dark?: boolean }) {
  return (
    <Link
      to="/"
      className="flex items-center gap-3 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
      aria-label="DevForge ICT — Home"
    >
      <img
        src="/assets/logo.svg"
        alt=""
        width="40"
        height="40"
        className="h-10 w-10"
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : undefined}
      />
      <span className={`flex items-center gap-2 text-lg font-bold tracking-tight ${dark ? 'text-white' : 'text-ink-900'}`}>
        DevForge
        <span className={`rounded-md px-1.5 py-0.5 font-mono text-xs font-bold tracking-widest ${dark ? 'bg-brand-600 text-white' : 'bg-ink-950 text-brand-300'}`}>ICT</span>
      </span>
    </Link>
  );
}
