import { useState } from 'react';
import { Link } from 'react-router';
import { priceOf, usd, useCart, type CartItem } from '../cart';
import { SHOP_OPEN, listingPath } from '../data/bots';

// Same header the server asks of every changing request (a cross-site form can't send it).
const CSRF_HEADER = 'x-requested-with';
const CSRF_VALUE = 'prairie-dashboard';

export default function Cart() {
  const cart = useCart();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lines = cart.items.flatMap((i) => { const p = priceOf(i); return p ? [{ i, ...p }] : []; });
  const onceTotal = lines.reduce((n, l) => n + l.once, 0);
  const monthlyTotal = lines.reduce((n, l) => n + l.monthly, 0);
  const path = (i: CartItem) => listingPath(i.slug);

  async function checkout(): Promise<void> {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json', [CSRF_HEADER]: CSRF_VALUE },
        body: JSON.stringify({ items: cart.items }),
      });
      const body = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !body.url) throw new Error(body.error || 'We could not start the checkout. Please try again.');
      window.location.assign(body.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not start the checkout. Please try again.');
      setBusy(false);
    }
  }

  return (
    <section className="section-pad">
      <div className="container-site max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl">Your cart</h1>
        {!SHOP_OPEN ? (
          <p className="mt-6 text-ink-700">Online ordering isn't open yet. See the <Link to="/bots" className="text-link">bots</Link> to try each one, or <Link to="/contact" className="text-link">get in touch</Link>.</p>
        ) : lines.length === 0 ? (
          <p className="mt-6 text-ink-700">Your cart is empty. <Link to="/bots" className="text-link">See the bots</Link>.</p>
        ) : (
          <>
            <ul className="mt-8 divide-y divide-ink-300 border-y border-ink-300">
              {lines.map((l) => (
                <li key={`${l.i.kind}:${l.i.slug}`} className="flex items-center justify-between gap-4 py-4">
                  <div>
                    <Link to={path(l.i)} className="font-bold text-ink-950 hover:underline">{l.name}</Link>
                    <p className="font-mono text-sm text-ink-600">
                      {[l.once > 0 ? `${usd(l.once)} today` : '', l.monthly > 0 ? `${usd(l.monthly)} per month` : ''].filter(Boolean).join(' + ')}
                    </p>
                  </div>
                  <button type="button" className="text-link text-sm" onClick={() => cart.drop(l.i)} aria-label={`Remove ${l.name} from the cart`}>Remove</button>
                </li>
              ))}
            </ul>
            <dl className="mt-6 space-y-1 text-ink-800">
              <div className="flex justify-between"><dt>Due today</dt><dd className="font-mono">{usd(onceTotal + monthlyTotal)}</dd></div>
              {monthlyTotal > 0 && <div className="flex justify-between"><dt>Then every month</dt><dd className="font-mono">{usd(monthlyTotal)}</dd></div>}
            </dl>
            <p className="mt-2 text-sm text-ink-600">Tax, if any, is added at checkout. Payment is handled by Stripe: we never see your card.</p>
            {error && <p role="alert" className="mt-4 text-sm font-bold text-signal-300">{error}</p>}
            <button type="button" className="btn-primary mt-6 w-full" disabled={busy} onClick={checkout}>
              {busy ? 'Opening checkout…' : 'Checkout'}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
