import { useCallback, useEffect, useState, type FormEvent } from 'react';

// Private operator dashboard. Client-only: the server refuses every /api/links call
// until this browser session has entered an emailed code AND a valid access key.
interface KeyInfo {
  state: 'none' | 'expired' | 'active';
  expiresAt: number | null;
  daysLeft: number | null;
}
interface Me {
  authenticated: boolean;
  email?: string;
  unlocked?: boolean;
  key?: KeyInfo;
  apps?: string[];
}
interface LinkRow {
  id: number;
  label: string;
  url: string;
  note: string;
}

const HEADERS = { 'content-type': 'application/json', 'x-requested-with': 'prairie-dashboard' };

async function api<T = Record<string, unknown>>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, { method, headers: HEADERS, credentials: 'same-origin', body: body === undefined ? undefined : JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status}).`);
  return data;
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto w-full max-w-md rounded-2xl bg-ink-100 p-6 text-left shadow-sm ring-1 ring-ink-200">
      <h1 className="text-2xl font-extrabold tracking-tight text-ink-950">{title}</h1>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function ErrorLine({ message }: { message: string }) {
  return message ? <p role="alert" className="text-sm font-medium text-red-300">{message}</p> : null;
}

function EmailSignIn({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function request(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('POST', '/api/auth/email', { email });
      setSent(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function verify(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('POST', '/api/auth/email/verify', { email, code: new FormData(e.currentTarget).get('code') });
      onDone();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!sent) {
    return (
      <Panel title="Dashboard sign-in">
        <form onSubmit={request} className="space-y-4">
          <label className="block text-sm font-semibold text-ink-900">Email
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required autoComplete="username" className="field-input mt-1" />
          </label>
          <ErrorLine message={error} />
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Sending…' : 'Email me a code'}</button>
        </form>
      </Panel>
    );
  }
  return (
    <Panel title="Check your email">
      <p className="text-sm text-ink-700">If that address can sign in, an 8-character code is on its way. It works once and expires in 10 minutes.</p>
      <form onSubmit={verify} className="space-y-4">
        <input name="code" required autoComplete="one-time-code" autoCapitalize="characters" maxLength={12} aria-label="Sign-in code" placeholder="ABCD2345" className="field-input font-mono tracking-widest" />
        <ErrorLine message={error} />
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Checking…' : 'Continue'}</button>
      </form>
      <button className="text-sm font-medium text-ink-700 underline" onClick={() => setSent(false)}>Use a different address or get a new code</button>
    </Panel>
  );
}

/** Shows a new key exactly once. */
function KeyReveal({ secret, expiresAt, onDone }: { secret: string; expiresAt: number; onDone: () => void }) {
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  return (
    <Panel title="Your new access key">
      <p className="text-sm text-ink-700">This is the only time it is shown. Store it in your password manager. It stops working on {new Date(expiresAt * 1000).toLocaleDateString()}.</p>
      <p className="break-all rounded-lg bg-ink-50 p-3 font-mono text-sm text-ink-950" data-testid="new-key">{secret}</p>
      <button type="button" className="btn-secondary w-full" onClick={() => navigator.clipboard?.writeText(secret).then(() => setCopied(true), () => undefined)}>
        {copied ? 'Copied' : 'Copy key'}
      </button>
      <label className="flex items-start gap-2 text-sm text-ink-900">
        <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} className="mt-1" />
        I saved this key somewhere safe.
      </label>
      <button className="btn-primary w-full" disabled={!saved} onClick={onDone}>Continue</button>
    </Panel>
  );
}

function KeyStep({ me, onDone }: { me: Me; onDone: () => void }) {
  const state = me.key?.state ?? 'none';
  const [error, setError] = useState('');
  const [made, setMade] = useState<{ key: string; expiresAt: number } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  async function unlock(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    try {
      await api('POST', '/api/auth/key', { key: new FormData(e.currentTarget).get('key') });
      onDone();
    } catch (err) {
      setError((err as Error).message);
    }
  }
  async function reset() {
    setError('');
    try {
      const out = await api<{ key: string; expiresAt: number }>('POST', '/api/auth/key/reset');
      setMade(out);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  if (made) return <KeyReveal secret={made.key} expiresAt={made.expiresAt} onDone={onDone} />;
  if (state !== 'active') {
    return (
      <Panel title={state === 'expired' ? 'Your key has expired' : 'Create your access key'}>
        <p className="text-sm text-ink-700">
          {state === 'expired'
            ? 'Keys last 20 days. You signed in with your email, so you can create a new one now.'
            : 'You signed in with your email. Create the key you will use from now on.'}
        </p>
        <ErrorLine message={error} />
        <button className="btn-primary w-full" onClick={reset}>Create a new key</button>
      </Panel>
    );
  }
  return (
    <Panel title="Enter your access key">
      <form onSubmit={unlock} className="space-y-4">
        <input name="key" required type="password" autoComplete="current-password" aria-label="Access key" placeholder="dfk_…" className="field-input font-mono" />
        <ErrorLine message={error} />
        <button className="btn-primary w-full">Unlock</button>
      </form>
      {!confirmReset ? (
        <button className="text-sm font-medium text-ink-700 underline" onClick={() => setConfirmReset(true)}>I lost my key</button>
      ) : (
        <div className="space-y-2 rounded-lg bg-ink-50 p-3 text-sm text-ink-800">
          <p>This makes a new key, ends the old one, and signs out every other session. We will email a notice.</p>
          <button className="btn-secondary" onClick={reset}>Yes, create a new key</button>
        </div>
      )}
    </Panel>
  );
}

function KeyPanel({ key_, onRotated }: { key_: KeyInfo; onRotated: () => void }) {
  const [made, setMade] = useState<{ key: string; expiresAt: number } | null>(null);
  const [error, setError] = useState('');
  const days = key_.daysLeft ?? 0;
  async function rotate() {
    setError('');
    try {
      setMade(await api<{ key: string; expiresAt: number }>('POST', '/api/auth/key/rotate'));
    } catch (err) {
      setError((err as Error).message);
    }
  }
  if (made) return <KeyReveal secret={made.key} expiresAt={made.expiresAt} onDone={() => { setMade(null); onRotated(); }} />;
  return (
    <div className={`rounded-xl p-4 ring-1 ${days <= 5 ? 'bg-amber-500/10 ring-amber-500/40' : 'bg-ink-100 ring-ink-200'}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-800">
          Access key expires {key_.expiresAt ? new Date(key_.expiresAt * 1000).toLocaleDateString() : ''} ({days <= 0 ? 'less than a day' : `${days} day${days === 1 ? '' : 's'}`} left).
          {days <= 5 && ' Rotate it soon.'}
        </p>
        <button className="btn-secondary" onClick={rotate}>Rotate key</button>
      </div>
      <ErrorLine message={error} />
    </div>
  );
}

function Apps({ apps }: { apps: string[] }) {
  const [error, setError] = useState('');
  async function open(name: string) {
    setError('');
    try {
      const { url } = await api<{ url: string }>('POST', `/api/sso/${encodeURIComponent(name)}`);
      window.location.assign(url);
    } catch (err) {
      setError((err as Error).message);
    }
  }
  if (!apps.length) return null;
  return (
    <div className="space-y-2">
      <h2 className="font-bold text-ink-950">Your apps</h2>
      <div className="flex flex-wrap gap-3">
        {apps.map((a) => <button key={a} className="btn-primary" onClick={() => open(a)}>Open {a}</button>)}
      </div>
      <ErrorLine message={error} />
    </div>
  );
}

function Links({ me, onRotated }: { me: Me; onRotated: () => void }) {
  const [links, setLinks] = useState<LinkRow[]>([]);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      setLinks((await api<{ links: LinkRow[] }>('GET', '/api/links')).links);
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function save(e: FormEvent<HTMLFormElement>, id?: number) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const body = { label: f.get('label'), url: f.get('url'), note: f.get('note') ?? '' };
    setError('');
    try {
      await (id ? api('PUT', `/api/links/${id}`, body) : api('POST', '/api/links', body));
      form.reset();
      setEditing(null);
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  }
  async function remove(id: number) {
    setError('');
    try {
      await api('DELETE', `/api/links/${id}`);
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const fields = (l?: LinkRow) => (
    <>
      <input name="label" required maxLength={60} defaultValue={l?.label} placeholder="Label" aria-label="Label" className="field-input" />
      <input name="url" required type="url" maxLength={500} defaultValue={l?.url} placeholder="https://…" aria-label="Address" className="field-input" />
      <input name="note" maxLength={200} defaultValue={l?.note} placeholder="Note (optional)" aria-label="Note" className="field-input" />
    </>
  );

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 text-left">
      <h1 className="text-3xl font-extrabold tracking-tight text-ink-950">Your tools</h1>
      {me.key && <KeyPanel key_={me.key} onRotated={onRotated} />}
      <Apps apps={me.apps ?? []} />
      <ErrorLine message={error} />
      <ul className="grid gap-3 sm:grid-cols-2">
        {links.map((l) =>
          editing === l.id ? (
            <li key={l.id} className="rounded-xl bg-ink-100 p-4 ring-1 ring-ink-200">
              <form onSubmit={(e) => save(e, l.id)} className="space-y-2">
                {fields(l)}
                <div className="flex gap-2">
                  <button className="btn-primary">Save</button>
                  <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
                </div>
              </form>
            </li>
          ) : (
            <li key={l.id} className="flex flex-col justify-between rounded-xl bg-ink-100 p-4 ring-1 ring-ink-200">
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-300 hover:underline">{l.label}</a>
              {l.note && <p className="mt-1 text-sm text-ink-600">{l.note}</p>}
              <div className="mt-3 flex gap-4 text-sm">
                <button className="font-medium text-ink-700 underline" onClick={() => setEditing(l.id)}>Edit</button>
                <button className="font-medium text-red-300 underline" onClick={() => remove(l.id)}>Delete</button>
              </div>
            </li>
          )
        )}
      </ul>
      <form onSubmit={(e) => save(e)} className="space-y-2 rounded-xl bg-ink-100 p-4 ring-1 ring-ink-200">
        <h2 className="font-bold text-ink-950">Add a link</h2>
        {fields()}
        <button className="btn-primary">Add link</button>
      </form>
    </div>
  );
}

export default function Dashboard() {
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    try {
      setMe(await api<Me>('GET', '/api/auth/me'));
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function signOut() {
    await api('POST', '/api/auth/logout').catch(() => undefined);
    await refresh();
  }

  let body: React.ReactNode;
  if (error) body = <ErrorLine message={error} />;
  else if (!me) body = <p className="text-ink-600">Loading…</p>;
  else if (!me.authenticated) body = <EmailSignIn onDone={refresh} />;
  else if (!me.unlocked) body = <KeyStep me={me} onDone={refresh} />;
  else body = <Links me={me} onRotated={refresh} />;

  return (
    <div className="space-y-6">
      {body}
      {me?.authenticated && (
        <p className="text-center text-sm text-ink-600">
          Signed in as {me.email}. <button className="font-medium underline" onClick={signOut}>Sign out</button>
        </p>
      )}
    </div>
  );
}
