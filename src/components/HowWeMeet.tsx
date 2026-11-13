// How meetings work. Shown on the home and contact pages so the policy reads
// the same everywhere: everything is remote, by Zoom and email.
const POINTS = [
  {
    title: 'Zoom & email, start to finish',
    body: "Nearly every project runs entirely over Zoom and email. You don't have to close up shop or drive anywhere, and every decision ends up in writing so nothing gets lost.",
    icon: (
      <>
        <rect x="2" y="6" width="14" height="12" rx="2" />
        <path d="M16 10l6-3v10l-6-3z" />
      </>
    ),
  },
  {
    title: 'No visits, no travel',
    body: 'Everything is set up and supported online. Nothing needs a site visit, so you never wait on a schedule or pay for travel.',
    icon: (
      <>
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
        <circle cx="12" cy="10" r="3" />
      </>
    ),
  },
  {
    title: 'Wherever you are, same service',
    body: 'A plumber in Phoenix and a salon in Boston get the same process, the same prices and the same person answering.',
    icon: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </>
    ),
  },
];

export default function HowWeMeet({ headingId = 'how-we-meet-heading' }: { headingId?: string }) {
  return (
    <div className="rounded-3xl border border-ink-100 bg-ink-100 p-6 shadow-card sm:p-8">
      <h2 id={headingId} className="text-2xl font-bold tracking-tight text-ink-950">How we meet</h2>
      <p className="mt-2 text-lg text-ink-600">
        Circuit11 is a remote-first shop. That keeps our overhead low, which keeps your price low.
      </p>
      <ul className="mt-6 space-y-5">
        {POINTS.map(({ title, body, icon }) => (
          <li key={title} className="flex gap-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-900/50 text-brand-300" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">{icon}</svg>
            </span>
            <div>
              <h3 className="font-semibold text-ink-900">{title}</h3>
              <p className="mt-1 text-ink-600">{body}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
