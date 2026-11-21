// The shop catalog behind /api/checkout (server/shop.ts). Circuit11 now sells care plans and projects by conversation,
// quoted and agreed first, so on-site checkout is closed and this list is empty.
//
// The checkout and Stripe webhook code is kept on purpose: the webhook still records orders paid through Stripe payment links
// (see /payment in public/_redirects). To sell something here again, add an entry to LISTINGS with a price and set SHOP_OPEN to true.

/** Checkout is closed until this is true: /api/checkout refuses while it is false. */
export const SHOP_OPEN = false;

/** Stripe product tax code sent with every checkout item (Stripe refuses items without one).
 *  txcd_10103001 = software as a service, business use. Override per listing with `taxCode`. */
export const DEFAULT_TAX_CODE = 'txcd_10103001';

export interface Listing {
  slug: string;
  name: string;
  priceCents?: number; // one-time, in US cents
  monthlyCents?: number; // US cents per month
  taxCode?: string; // defaults to DEFAULT_TAX_CODE
}

export const LISTINGS: Listing[] = [];
