# Circuit11 Shop: build spec

A store on circuit11.com, run by Circuit11 as a local tech shop, that sells **websites and the software that goes with them**: ready-made
site templates by business type, add-ons and software (Circuit11 AI assistant, online booking, review requests, menu editor, care
plan), one cart, one checkout with a saved card, and a "My shop" page of everything a client owns.

## Scope rules (this is a one-person business)

- **Everything is sold, built and supported online.** Work happens by email and Zoom; nothing needs a site visit, and nothing is remote-desktop IT repair. There is no "fixes and setup" department, no hourly tech help, no on-site anything.
- **Capacity is a product feature.** The store shows "build slots" per month (for example 3 of 4 open) and the order panel says when the next slot opens. When slots are full, ordering still works but the start date moves out. Set the real number from how many launches you can deliver, not from the 5-day promise.
- **Add-ons stay productized.** Software that runs on its own (Circuit11 AI, booking, review requests) scales; anything that needs your hands per customer does not belong on the shelf.

## Look and feel

It must read as a local tech shop: friendly, a bit geeky, "here for what you need", not a government portal, a corporate IT
vendor or a copy of a game store. The visual language is a circuit board: cards are little boards with copper mounting
holes and part numbers (`TPL-01`, `PLG-01`), dividers are copper traces with vias, labels read like silkscreen, spec readouts
like instruments. There is no sidebar of genres. Three looks share one token set and a visible switch so the choice can be made
with customers.
**Decision: Circuit.** (Terminal, Maker and a light Prairie look were compared and set aside.) Circuit tokens: background
`#06140e`, band `#040d09`, card `#0d2f20` / `#11382a`, border `#1d4a33` / `#2f7a52`, text `#eaf6ee`, muted `#a9c9b6`, copper
gold `#e6b34a` (the one action color; button text `#1a1204`), link mint `#7ee0a6`, ok `#5ee38f`. B612 headings and body, B612
Mono for readouts, part numbers and prices. A faint 28px grid pattern on the background. Lowest text pairing is 7.2:1.
The company is **Circuit11**; the shop is a section of it, so the header reads "Circuit11" with "Tech Shop" under it.
Copy is plain-spoken and local: Wichita and Kansas, "by email and Zoom", posted prices, one real person answers.

A clickable mockup of every screen below was made alongside this file.

## Websites: genres and first catalog

Genres are the unit of expansion. Launch with three, three templates each (placeholder names):

| Genre | Templates | Who it is for |
|---|---|---|
| Trades | Torque (auto and diesel), Forge (plumbing, HVAC, electrical), Crew (roofing, landscaping, contractors) | Crews that live on calls and quote requests |
| Personal services | Chair (salons, barbers), Studio Hours (nails, lashes, spa), Wag (pet groomers) | Appointments and regulars |
| Shops & Food | Corner Shop (retail), Daily Grind (cafes, bakeries), Menu Board (restaurants, food trucks) | Hours, a menu or catalog, foot traffic |

Warehouses and other B2B businesses are deliberately left for a later "Industrial & B2B" genre: a different buyer who wants
quotes and portals, not a storefront. A "vote for the next genre" list on the How it works page collects demand for new genres.

## Screens

- `/` shop home: a large "What do you need?" search with quick chips, two departments (Websites, Add-ons & software), popular items, the build-slots counter, and an "Ask a person" box for anyone unsure.
- `/templates` Websites: aisle plates for genres, feature filter chips (booking, menu, quote form, catalog, gallery), search, a "shop favorite" panel, a grid of template cards each with a `TPL-nn` tag, a screenshot, tags, price and a spec readout (pages, build time, booking).
- `/templates/:slug` detail: browser-framed preview and screenshots, what is included, add-ons compatible with the genre, and an order panel (due today, then monthly) with Add to cart and Buy now.
- `/addons` Add-ons & software: every add-on, with the genres it fits.
- `/cart`, `/checkout`, `/thanks`: cart, payment, then the intake form and a "flight plan" timeline.
- `/shop` "My shop" (signed in): sites with status, plugins with next charge and cancel, payment methods, receipts, "Manage billing".
- `/how`: four steps plus genre voting.

Template and plugin data live in code (`src/data/templates.ts`) and are prerendered like the rest of the site, so each
template page is static and indexable. No catalog database is needed for version one.

## Payments, the way a game store does it

What makes that kind of checkout feel good is a persistent account: one cart, one checkout, a card saved once, and a library
that remembers what you own. Mapped to Stripe, so Circuit11 never touches card data:

1. **One Stripe Customer per client**, created at first checkout. Clients sign in with the existing emailed 6-digit code (no password); the server already has `login_codes`.
2. **Cart to one Checkout Session.** Hosted Stripe Checkout. When the cart has monthly plugins the session is in subscription mode with the one-time template and plugin prices as extra line items; a cart with no monthly items is a one-time payment.
3. **Saved card.** The card is saved on the Customer (subscription mode does this automatically; one-time carts set `setup_future_usage`). Returning clients see their saved card in Checkout, and plugin renewals and later add-ons charge it.
4. **My shop from webhooks.** `checkout.session.completed`, `invoice.paid`, `customer.subscription.updated`, `customer.subscription.deleted` and `charge.refunded` keep orders, projects and plugin subscriptions in our database current. My shop is read from our database, never trusted from the browser.
5. **Manage billing** opens a Stripe Billing Portal session: update a card, view invoices, cancel a plugin.
6. **Receipts** come from Stripe and are listed in the library.
7. **Test mode first.** Build and demo against Stripe test keys, as Circuit11 AI does, before live keys.

Phase 0 needs none of this: each template is a Stripe product with a Payment Link, created by the existing
`deploy/stripe-catalog.json` and `deploy/setup-stripe.py`, and `/success` already exists.

## Data (Postgres, new migrations)

- `customers(id, email, stripe_customer_id, created_at)`
- `orders(id, customer_id, stripe_session_id, status, total_once_cents, created_at)`
- `order_items(id, order_id, kind template|plugin, ref, price_once_cents, price_monthly_cents)`
- `projects(id, order_id, template_id, status paid|intake|drafting|review|revisions|live, intake jsonb, preview_url, domain, revisions_left)`
- `subscriptions(id, customer_id, stripe_subscription_id, plugin_id, status, current_period_end)`
- `genre_votes(genre, count)` and `genre_requests(text, email, created_at)`

## Fulfillment (the part clients are really buying)

Paid, then intake form, then first draft in about 5 business days, then two rounds of changes, then launch (domain, hosting,
handoff notes). The operator dashboard gets an Orders board with one column per project status. The first draft starts from
the chosen template and can be produced with the outreach tool's MVP generator, which already researches a business and builds
a styled page from its own site, logo and notes.

## Plugins

Sold on the side and addable later from the library. Placeholders: Circuit11 AI assistant (monthly), online booking, review
requests, menu editor, TLC care plan (monthly). Each lists the genres it fits. Circuit11 AI plugins link
to the client's Circuit11 AI workspace through the existing single sign-on.

## Build order

0. **Catalog and Payment Links** (days): templates data file, `/templates` pages, one Payment Link per template, intake by email form. Sells the first sites with no accounts.
1. **Cart, Checkout, accounts, library**: customers, email-code sign-in, Checkout Sessions, webhooks, orders and projects tables, read-only library, operator Orders board.
2. **Plugins and billing**: plugin subscriptions, Billing Portal, add a plugin to an existing site, Circuit11 AI link.
3. **Growth**: genre voting results in the operator dashboard, outreach tool feeding drafts, reviews and case studies.

## Open decisions

- **Prices and what "launch" includes.** Everything in the mockup is placeholder.
- **Refunds.** When can a client get money back: before work starts only, or partly after the first draft?
- **Sales tax.** Whether and how to charge Kansas sales tax on these services (Stripe Tax can calculate it).
- **Domains.** Who buys and owns the client's domain, and who renews it.
- **Capacity.** How many launches per month you can really deliver, which sets the build-slots number and the promised turnaround.
