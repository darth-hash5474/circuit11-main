import { useCallback, useEffect, useState, type FormEvent } from 'react';

// The private operator dashboard: sign in, unlock with the authenticator, then Links and Messages.
// Nothing here is prerendered beyond a loading line; everything comes from /api after sign-in.

type Reply<T> = { ok: boolean; status: number; data: T | null; error: string };

async function api<T = unknown>(method: string, path: string, body?: unknown): Promise<Reply<T>> {
  try {
    const res = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: {
        'x-requested-with': 'prairie-dashboard',
        ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    let data: unknown = null;
    try {
      data = await res.json();
    } catch {
      // no body
    }
    const message = data && typeof data === 'object' && 'error' in data ? String((data as { error: unknown }).error) : '';
    return { ok: res.ok, status: res.status, data: data as T | null, error: res.ok ? '' : message || 'Something went wrong.' };
  } catch {
    return { ok: false, status: 0, data: null, error: 'Could not reach the server.' };
  }
}

type Me = {
  authenticated: boolean;
  email?: string;
  unlocked?: boolean;
  mfa?: { enrolled: boolean; pending: boolean; recoveryCodesLeft: number; lockedForS: number; required: boolean };
};
type Link = { id: number; label: string; url: string; note: string };
type Submission = {
  id: number;
  name: string;
  email: string;
  business: string;
  phone: string;
  address: string;
  message: string;
  createdAt: number;
  readAt: number | null;
};
type SubmissionPage = { submissions: Submission[]; total: number; unread: number };

const DANGER_BTN =
  'inline-flex min-h-[2.75rem] items-center justify-center rounded-lg border border-red-300 bg-white px-5 py-2 text-sm font-semibold text-red-800 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600';

function ErrorLine({ text }: { text: string }) {
  return text ? (
    <p role="alert" className="text-sm font-medium text-red-800">
      {text}
    </p>
  ) : null;
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card mx-auto max-w-md space-y-5">
      <h1 className="text-2xl font-bold text-ink-950">{title}</h1>
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------- sign in
function SignIn({ onDone }: { onDone: () => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    const r = await api('POST', '/api/auth/login', { email: form.get('email'), password: form.get('password') });
    setBusy(false);
    if (r.ok) onDone();
    else setError(r.error);
  }
  return (
    <Panel title="Operator sign in">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="dash-email" className="block text-sm font-medium text-ink-700">Email</label>
          <input id="dash-email" name="email" type="email" required autoComplete="username" className="field-input" />
        </div>
        <div>
          <label htmlFor="dash-password" className="block text-sm font-medium text-ink-700">Password</label>
          <input id="dash-password" name="password" type="password" required autoComplete="current-password" className="field-input" />
        </div>
        <ErrorLine text={error} />
        <button type="submit" className="btn-primary w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </Panel>
  );
}

// ---------------------------------------------------------------------------- authenticator
function CodeForm({ label, submitLabel, onSubmit }: { label: string; submitLabel: string; onSubmit: (code: string) => Promise<string> }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get('code') ?? '');
    setBusy(true);
    setError(await onSubmit(code));
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="dash-code" className="block text-sm font-medium text-ink-700">{label}</label>
        <input id="dash-code" name="code" type="text" inputMode="numeric" required autoComplete="one-time-code" className="field-input" />
      </div>
      <ErrorLine text={error} />
      <button type="submit" className="btn-primary w-full" disabled={busy}>{submitLabel}</button>
    </form>
  );
}

function Enroll({ onDone }: { onDone: () => void }) {
  const [setup, setSetup] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [recovery, setRecovery] = useState<string[] | null>(null);
  const [error, setError] = useState('');

  async function begin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const r = await api<{ secret: string; otpauthUri: string }>('POST', '/api/auth/mfa/begin', {
      password: new FormData(e.currentTarget).get('password'),
    });
    if (r.ok && r.data) setSetup(r.data);
    else setError(r.error);
  }

  if (recovery) {
    return (
      <>
        <p className="text-ink-700">Your authenticator is set up. Save these recovery codes somewhere safe. Each works once if you lose your phone, and they are not shown again.</p>
        <pre className="rounded-lg bg-ink-50 p-4 font-mono text-sm text-ink-900">{recovery.join('\n')}</pre>
        <button type="button" className="btn-primary w-full" onClick={onDone}>I have saved them</button>
      </>
    );
  }
  if (setup) {
    return (
      <>
        <p className="text-ink-700">
          Add this key to your authenticator app (choose “enter a setup key”), or{' '}
          <a className="text-link" href={setup.otpauthUri}>open it in the app on this device</a>.
        </p>
        <p className="break-all rounded-lg bg-ink-50 p-3 font-mono text-sm text-ink-900">{setup.secret}</p>
        <CodeForm
          label="Six-digit code from the app"
          submitLabel="Finish setup"
          onSubmit={async (code) => {
            const r = await api<{ recoveryCodes: string[] }>('POST', '/api/auth/mfa/confirm', { code });
            if (r.ok && r.data) setRecovery(r.data.recoveryCodes);
            return r.ok ? '' : r.error;
          }}
        />
      </>
    );
  }
  return (
    <form onSubmit={begin} className="space-y-4">
      <p className="text-ink-700">Set up an authenticator app. Confirm your password to start.</p>
      <div>
        <label htmlFor="dash-pw2" className="block text-sm font-medium text-ink-700">Password</label>
        <input id="dash-pw2" name="password" type="password" required autoComplete="current-password" className="field-input" />
      </div>
      <ErrorLine text={error} />
      <button type="submit" className="btn-primary w-full">Start setup</button>
    </form>
  );
}

function Unlock({ me, onDone }: { me: Me; onDone: () => void }) {
  async function signOut() {
    await api('POST', '/api/auth/logout');
    onDone();
  }
  return (
    <Panel title={me.mfa?.enrolled ? 'Unlock the dashboard' : 'Set up your authenticator'}>
      {me.mfa?.enrolled ? (
        <>
          <p className="text-ink-700">Enter the code from your authenticator app, or a recovery code.</p>
          {me.mfa.lockedForS > 0 && <p className="text-sm text-ink-600">Too many wrong codes. Try again in about {Math.ceil(me.mfa.lockedForS / 60)} minutes.</p>}
          <CodeForm
            label="Code"
            submitLabel="Unlock"
            onSubmit={async (code) => {
              const r = await api('POST', '/api/auth/mfa/verify', { code });
              if (r.ok) onDone();
              return r.ok ? '' : r.error;
            }}
          />
        </>
      ) : (
        <Enroll onDone={onDone} />
      )}
      <button type="button" className="text-link text-sm" onClick={signOut}>Sign out</button>
    </Panel>
  );
}

// ---------------------------------------------------------------------------- links
function LinksPanel({ authLost }: { authLost: (r: Reply<unknown>) => boolean }) {
  const [links, setLinks] = useState<Link[]>([]);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<number | null>(null);

  useEffect(() => {
    void (async () => {
      const r = await api<{ links: Link[] }>('GET', '/api/links');
      if (authLost(r)) return;
      if (r.ok && r.data) setLinks(r.data.links);
      else setError(r.error);
    })();
  }, [authLost]);

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const r = await api<Link>('POST', '/api/links', { label: f.get('label'), url: f.get('url'), note: f.get('note') });
    if (authLost(r)) return;
    if (r.ok && r.data) {
      setLinks((all) => [...all, r.data!]);
      setError('');
      form.reset();
    } else setError(r.error);
  }

  async function save(e: FormEvent<HTMLFormElement>, id: number) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const r = await api<Link>('PUT', `/api/links/${id}`, { label: f.get('label'), url: f.get('url'), note: f.get('note') ?? '' });
    if (authLost(r)) return;
    if (r.ok && r.data) {
      setLinks((all) => all.map((l) => (l.id === id ? r.data! : l)));
      setEditing(null);
      setError('');
    } else setError(r.error);
  }

  async function remove(link: Link) {
    if (!window.confirm(`Delete the link “${link.label}”?`)) return;
    const r = await api('DELETE', `/api/links/${link.id}`);
    if (authLost(r)) return;
    if (r.ok) setLinks((all) => all.filter((l) => l.id !== link.id));
    else setError(r.error);
  }

  return (
    <div className="space-y-6">
      <ul className="grid gap-4 sm:grid-cols-2">
        {links.map((l) =>
          editing === l.id ? (
            <li key={l.id} className="card">
              <form onSubmit={(e) => save(e, l.id)} className="space-y-2">
                <input name="label" required maxLength={60} defaultValue={l.label} aria-label="Name" className="field-input" />
                <input name="url" type="url" required maxLength={500} defaultValue={l.url} aria-label="Link" className="field-input" />
                <input name="note" maxLength={200} defaultValue={l.note} placeholder="Note (optional)" aria-label="Note" className="field-input" />
                <div className="flex gap-2">
                  <button type="submit" className="btn-primary">Save</button>
                  <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
                </div>
              </form>
            </li>
          ) : (
            <li key={l.id} className="card flex items-start justify-between gap-4">
              <div className="min-w-0">
                <a href={l.url} target="_blank" rel="noopener noreferrer" className="text-link text-lg">{l.label}</a>
                {l.note && <p className="mt-1 text-sm text-ink-600">{l.note}</p>}
              </div>
              <div className="flex shrink-0 gap-4 text-sm">
                <button type="button" className="text-link" onClick={() => setEditing(l.id)} aria-label={`Edit ${l.label}`}>Edit</button>
                <button type="button" className="text-red-800 underline" onClick={() => remove(l)} aria-label={`Delete ${l.label}`}>Delete</button>
              </div>
            </li>
          )
        )}
      </ul>
      <form onSubmit={add} className="card grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="link-label" className="block text-sm font-medium text-ink-700">Name</label>
          <input id="link-label" name="label" required maxLength={60} className="field-input" />
        </div>
        <div>
          <label htmlFor="link-url" className="block text-sm font-medium text-ink-700">Link (https://…)</label>
          <input id="link-url" name="url" type="url" required className="field-input" />
        </div>
        <div>
          <label htmlFor="link-note" className="block text-sm font-medium text-ink-700">Note (optional)</label>
          <input id="link-note" name="note" maxLength={200} className="field-input" />
        </div>
        <div className="sm:col-span-3 space-y-3">
          <ErrorLine text={error} />
          <button type="submit" className="btn-secondary">Add link</button>
        </div>
      </form>
    </div>
  );
}

// ---------------------------------------------------------------------------- messages
const PAGE = 20;
const mailtoFor = (email: string): string =>
  `mailto:${encodeURIComponent(email).replace(/%40/g, '@')}?subject=${encodeURIComponent('Re: your message to DevForge ICT')}`;

function MessagesPanel({ authLost, onUnread }: { authLost: (r: Reply<unknown>) => boolean; onUnread: (n: number) => void }) {
  const [page, setPage] = useState<SubmissionPage | null>(null);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState('');

  const load = useCallback(
    async (at: number) => {
      const r = await api<SubmissionPage>('GET', `/api/contact-submissions?limit=${PAGE}&offset=${at}`);
      if (authLost(r)) return;
      if (r.ok && r.data) {
        // Deleting the last message on a later page: step back to the previous one.
        if (r.data.submissions.length === 0 && at > 0) return load(Math.max(0, at - PAGE));
        setPage(r.data);
        setOffset(at);
        setError('');
        onUnread(r.data.unread);
      } else setError(r.error);
    },
    [authLost, onUnread]
  );

  useEffect(() => {
    void load(0);
  }, [load]);

  async function toggle(s: Submission) {
    const r = await api('PATCH', `/api/contact-submissions/${s.id}`, { read: s.readAt === null });
    if (authLost(r)) return;
    if (r.ok) await load(offset);
    else setError(r.error);
  }

  async function remove(s: Submission) {
    if (!window.confirm(`Delete the message from ${s.name}? This cannot be undone.`)) return;
    const r = await api('DELETE', `/api/contact-submissions/${s.id}`);
    if (authLost(r)) return;
    if (r.ok) await load(offset);
    else setError(r.error);
  }

  if (!page) return error ? <ErrorLine text={error} /> : <p className="text-ink-600">Loading messages…</p>;
  const first = page.total === 0 ? 0 : offset + 1;
  const last = offset + page.submissions.length;

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-600" aria-live="polite">
        {page.total === 0 ? 'No messages yet.' : `Showing ${first}–${last} of ${page.total}. ${page.unread} unread.`}
      </p>
      <ErrorLine text={error} />
      {page.submissions.map((s) => (
        <article key={s.id} className={`card space-y-3 ${s.readAt === null ? 'border-brand-300' : ''}`}>
          <header className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold text-ink-950">
              {s.name} <span className="font-normal text-ink-600">· {s.business}</span>{' '}
              {s.readAt === null && <span className="ml-1 rounded-full bg-brand-600 px-2 py-0.5 text-xs font-semibold text-white">New</span>}
            </h2>
            <time className="text-sm text-ink-600" dateTime={new Date(s.createdAt * 1000).toISOString()}>
              {new Date(s.createdAt * 1000).toLocaleString()}
            </time>
          </header>
          <dl className="grid gap-1 text-sm text-ink-700 sm:grid-cols-3">
            <div><dt className="sr-only">Email</dt><dd><a className="text-link" href={mailtoFor(s.email)}>{s.email}</a></dd></div>
            <div><dt className="sr-only">Phone</dt><dd><a className="text-link" href={`tel:${s.phone.replace(/[^\d+]/g, '')}`}>{s.phone}</a></dd></div>
            <div><dt className="sr-only">Location</dt><dd>{s.address}</dd></div>
          </dl>
          <p className="whitespace-pre-wrap break-words text-ink-900">{s.message}</p>
          <div className="flex flex-wrap gap-3">
            <a className="btn-primary" href={mailtoFor(s.email)}>Reply</a>
            <button type="button" className="btn-secondary" onClick={() => toggle(s)}>
              {s.readAt === null ? 'Mark read' : 'Mark unread'}
            </button>
            <button type="button" className={DANGER_BTN} onClick={() => remove(s)}>Delete</button>
          </div>
        </article>
      ))}
      {page.total > PAGE && (
        <nav className="flex gap-3" aria-label="Message pages">
          <button type="button" className="btn-secondary" disabled={offset === 0} onClick={() => load(Math.max(0, offset - PAGE))}>Newer</button>
          <button type="button" className="btn-secondary" disabled={last >= page.total} onClick={() => load(offset + PAGE)}>Older</button>
        </nav>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------- the unlocked dashboard
function Console({ me, refresh }: { me: Me; refresh: () => void }) {
  const [tab, setTab] = useState<'links' | 'messages'>('links');
  const [unread, setUnread] = useState(0);

  // A 401 or 403 means the session ended or locked again: go back to sign-in or the code prompt.
  const authLost = useCallback(
    (r: Reply<unknown>): boolean => {
      if (r.status === 401 || r.status === 403) {
        refresh();
        return true;
      }
      return false;
    },
    [refresh]
  );

  async function signOut() {
    await api('POST', '/api/auth/logout');
    refresh();
  }

  const tabClass = (active: boolean): string =>
    `min-h-[2.75rem] border-b-2 px-4 text-sm font-semibold ${active ? 'border-brand-600 text-brand-800' : 'border-transparent text-ink-600 hover:text-ink-900'}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-ink-950">Dashboard</h1>
        <p className="text-sm text-ink-600">
          {me.email} · <button type="button" className="text-link" onClick={signOut}>Sign out</button>
        </p>
      </div>
      <div role="tablist" aria-label="Dashboard sections" className="flex border-b border-ink-100">
        <button type="button" role="tab" id="tab-links" aria-selected={tab === 'links'} aria-controls="panel-links" className={tabClass(tab === 'links')} onClick={() => setTab('links')}>
          Links
        </button>
        <button type="button" role="tab" id="tab-messages" aria-selected={tab === 'messages'} aria-controls="panel-messages" className={tabClass(tab === 'messages')} onClick={() => setTab('messages')}>
          Messages
          {unread > 0 && (
            <span className="ml-2 rounded-full bg-brand-600 px-2 py-0.5 text-xs text-white">
              {unread}<span className="sr-only"> unread</span>
            </span>
          )}
        </button>
      </div>
      {/* Both stay mounted so the unread count is known from the first moment. */}
      <div role="tabpanel" id="panel-links" aria-labelledby="tab-links" hidden={tab !== 'links'}>
        <LinksPanel authLost={authLost} />
      </div>
      <div role="tabpanel" id="panel-messages" aria-labelledby="tab-messages" hidden={tab !== 'messages'}>
        <MessagesPanel authLost={authLost} onUnread={setUnread} />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [me, setMe] = useState<Me | 'failed' | null>(null);
  const refresh = useCallback(() => {
    void (async () => {
      const r = await api<Me>('GET', '/api/auth/me');
      setMe(r.ok && r.data ? r.data : 'failed');
    })();
  }, []);
  useEffect(refresh, [refresh]);

  if (me === null) return <p className="text-center text-ink-600">Loading…</p>;
  if (me === 'failed') {
    return (
      <Panel title="Dashboard">
        <p className="text-ink-700">Could not reach the server.</p>
        <button type="button" className="btn-primary" onClick={refresh}>Try again</button>
      </Panel>
    );
  }
  if (!me.authenticated) return <SignIn onDone={refresh} />;
  if (!me.unlocked) return <Unlock me={me} onDone={refresh} />;
  return <Console me={me} refresh={refresh} />;
}
