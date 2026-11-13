// The cart lives in the visitor's browser. The server never trusts it: at checkout it re-prices every item from its own
// catalog, so this file only remembers which items were picked.
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { LISTINGS, SHOP_OPEN, findListing } from './data/bots';

export interface CartItem {
  kind: 'listing';
  slug: string;
}
const KEY = 'c11-cart';
const EVENT = 'c11-cart-changed';
export const MAX_ITEMS = 10;

export const usd = (cents: number): string => `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: cents % 100 ? 2 : 0 })}`;

/** What one item costs: once today, and per month. Zero for both means it can't be bought online. */
export function priceOf(item: CartItem): { name: string; once: number; monthly: number } | null {
  const l = findListing(item.slug);
  return l ? { name: l.name, once: l.priceCents ?? 0, monthly: l.monthlyCents ?? 0 } : null;
}
export const buyable = (item: CartItem): boolean => {
  const p = priceOf(item);
  return Boolean(p && (p.once > 0 || p.monthly > 0));
};

function read(): CartItem[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    const known = new Set(LISTINGS.map((l) => `listing:${l.slug}`));
    return raw.filter((i): i is CartItem => known.has(`${i?.kind}:${i?.slug}`)).slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}
function write(items: CartItem[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    // private windows can refuse storage; the cart then lasts only until the page changes
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);
  useEffect(() => {
    const sync = (): void => setItems(read());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  const has = useCallback((i: CartItem) => items.some((x) => x.kind === i.kind && x.slug === i.slug), [items]);
  const add = useCallback((i: CartItem) => {
    const now = read();
    if (!now.some((x) => x.kind === i.kind && x.slug === i.slug) && now.length < MAX_ITEMS) write([...now, i]);
  }, []);
  const drop = useCallback((i: CartItem) => write(read().filter((x) => !(x.kind === i.kind && x.slug === i.slug))), []);
  const clear = useCallback(() => write([]), []);
  return { items, has, add, drop, clear };
}

/** Shown only while the shop is open and the item has a price. */
export function AddToCart({ item }: { item: CartItem }) {
  const cart = useCart();
  if (!SHOP_OPEN || !buyable(item)) return null;
  return cart.has(item) ? (
    <Link to="/cart" className="btn-secondary mt-5 w-full">In your cart. View cart</Link>
  ) : (
    <button type="button" className="btn-primary mt-5 w-full" onClick={() => cart.add(item)}>
      Add to cart
    </button>
  );
}

export function CartLink() {
  const { items } = useCart();
  if (!SHOP_OPEN) return null;
  return <Link to="/cart" className="nav-link inline-flex">Cart{items.length ? ` (${items.length})` : ''}</Link>;
}
