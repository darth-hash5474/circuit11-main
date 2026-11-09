import { useCallback, useEffect, useState, type FormEvent } from 'react';

// Private operator dashboard. Client-only: the server refuses every /api/links call
// unless this browser session has entered an authenticator code.
interface MfaStatus {
  enrolled: boolean;
  lockedForS: number;
  recoveryCodesLeft: number;
}
interface Me {
  authenticated: boolean;
  email?: string;
  unlocked?: boolean;
  required?: boolean;
  mfa?: MfaStatus;
}
interface LinkRow {
  id: number;
  label: string;
  url: string;
  note: string;
}
interface Setup {
  secret: string;
  otpauthUri: string;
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
    <section className="mx-auto w-full max-w-md rounded-2xl bg-white p-6 text-left shadow-sm ring-1 ring-ink-200">
      <h1 className="text-2xl font-extrabold tracking-tight text-ink-950">{title}</h1>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function ErrorLine({ message }: { message: string }) {
  return message ? <p role="alert" className="text-sm font-medium text-red-700">{message}</p> : null;
}

function Login({ onDone }: { onDone: () => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    try {
      await api('POST', '/api/auth/login', { email: form.get('email'), password: form.get('password') });
      onDone();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Panel title="Dashboard sign-in">
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-semibold text-ink-900">Email
          <input name="email" type="email" required autoComplete="username" className="field-input mt-1" />
        </label>
        <label className="block text-sm font-semibold text-ink-900">Password
          <input name="password" type="password" required autoComplete="current-password" className="field-input mt-1" />
        </label>
        <ErrorLine message={error} />
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </Panel>
  );
}

function Authenticator({ me, onDone }: { me: Me; onDone: () => void }) {
  const enrolled = !!me.mfa?.enrolled;
  const [setup, setSetup] = useState<Setup | null>(null);
  const [recovery, setRecovery] = useState<string[] | null>(null);
  const [error, setError] = useState('');

  async function begin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    try {
      setSetup(await api<Setup>('POST', '/api/auth/mfa/begin', { password: new FormData(e.currentTarget).get('password') }));
    } catch (err) {
      setError((err as Error).message);
    }
  }
  async function code(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    const value = new FormData(e.currentTarget).get('code');
    try {
      if (enrolled) {
        await api('POST', '/api/auth/mfa/verify', { code: value });
        onDone();
      } else {
        const done = await api<{ recoveryCodes: string[] }>('POST', '/api/auth/mfa/confirm', { code: value });
        setRecovery(done.recoveryCodes);
      }
    } catch (err) {
      setError((err as Error).message);
    }
  }

  if (recovery) {
    return (
      <Panel title="Save your recovery codes">
        <p className="text-sm text-ink-700">Each code works once if you lose your phone. They are shown only now.</p>
        <ul className="grid grid-cols-2 gap-2 font-mono text-sm text-ink-950">{recovery.map((c) => <li key={c}>{c}</li>)}</ul>
        <button className="btn-primary w-full" onClick={onDone}>I saved them</button>
      </Panel>
    );
  }
  if (!enrolled && !setup) {
    return (
      <Panel title="Set up your authenticator">
        <p className="text-sm text-ink-700">The dashboard stays locked until you enter a code from an authenticator app. Confirm your password to begin.</p>
        <form onSubmit={begin} className="space-y-4">
          <input name="password" type="password" required autoComplete="current-password" aria-label="Password" className="field-input" />
          <ErrorLine message={error} />
          <button className="btn-primary w-full">Continue</button>
        </form>
      </Panel>
    );
  }
  return (
    <Panel title={enrolled ? 'Enter your authenticator code' : 'Add it to your authenticator app'}>
      {setup && (
        <div className="space-y-2 text-sm text-ink-700">
          <p>Add this key to your authenticator app, or open the setup link on your phone.</p>
          <p className="break-all rounded-lg bg-ink-50 p-3 font-mono text-ink-950">{setup.secret}</p>
          <a className="font-semibold text-brand-800 underline" href={setup.otpauthUri}>Open in authenticator app</a>
        </div>
      )}
      <form onSubmit={code} className="space-y-4">
        <input name="code" required inputMode="numeric" autoComplete="one-time-code" aria-label="Authenticator or recovery code" placeholder="123456" className="field-input" />
        <ErrorLine message={error} />
        <button className="btn-primary w-full">{enrolled ? 'Unlock' : 'Confirm and unlock'}</button>
      </form>
      {enrolled && <p className="text-xs text-ink-600">Lost your phone? Enter a recovery code instead.</p>}
    </Panel>
  );
}

function Links() {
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
      <ErrorLine message={error} />
      <ul className="grid gap-3 sm:grid-cols-2">
        {links.map((l) =>
          editing === l.id ? (
            <li key={l.id} className="rounded-xl bg-white p-4 ring-1 ring-ink-200">
              <form onSubmit={(e) => save(e, l.id)} className="space-y-2">
                {fields(l)}
                <div className="flex gap-2">
                  <button className="btn-primary">Save</button>
                  <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
                </div>
              </form>
            </li>
          ) : (
            <li key={l.id} className="flex flex-col justify-between rounded-xl bg-white p-4 ring-1 ring-ink-200">
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-800 hover:underline">{l.label}</a>
              {l.note && <p className="mt-1 text-sm text-ink-600">{l.note}</p>}
              <div className="mt-3 flex gap-4 text-sm">
                <button className="font-medium text-ink-700 underline" onClick={() => setEditing(l.id)}>Edit</button>
                <button className="font-medium text-red-700 underline" onClick={() => remove(l.id)}>Delete</button>
              </div>
            </li>
          )
        )}
      </ul>
      <form onSubmit={(e) => save(e)} className="space-y-2 rounded-xl bg-white p-4 ring-1 ring-ink-200">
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
  else if (!me.authenticated) body = <Login onDone={refresh} />;
  else if (!me.unlocked) body = <Authenticator me={me} onDone={refresh} />;
  else body = <Links />;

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
