# Circuit11: AI bots & tools for competitive gaming

The site for Circuit11, a fully remote, self-serve store for Circuit11's own AI bots and tools (sold by subscription, no third-party sellers) for competitive and casual gaming communities in **CS2, League of Legends, VALORANT and Marvel Rivals**. There are no calls or meetings: everything is a form and email. It lists game-specific bots (competitive for leagues and teams, casual for clubs and communities). It's a **React app** (Vite + React Router + Tailwind CSS) that gets **prerendered to static HTML** at build time. Every page ships its real content and SEO tags, and React takes over in the browser. It's hosted on Fly.io behind one Node server (`server/index.ts`, Hono) that serves the pages, applies the redirects, forwards old hostnames, runs the contact form handler (`functions/api/contact.ts`, which sends the message through Resend) and hosts the private operator dashboard.

## Quick start

```bash
npm install
npm run dev       # dev server with hot reload (client-rendered, no prerender)
npm run typecheck # type-check the app, scripts, configs, and Pages Function
npm run build     # typecheck + production build + prerender -> dist/
npm run preview   # serve dist/ locally (no contact form)
npm run build:server && npm start   # the real production bundle on :8080, contact form included
```

`npm start` needs `RESEND_API_KEY` and `RESEND_FROM` in the environment for the contact form to actually send. In production, paid orders are recorded only when `DATABASE_URL` is set (without it the site, checkout and contact form still run and the log says so).

## Project layout

| Path | What it is |
|------|------------|
| `index.html` | Vite HTML template. Holds the site-wide `<head>` tags; per-page tags are injected at `<!--app-head-->` |
| `src/main.tsx` | Browser entry. Hydrates the prerendered HTML |
| `src/entry-server.jsx` | Build-time entry used by the prerender script |
| `src/App.tsx` | Routes (`/`, `/bots`, `/bots/:slug`, `/games`, `/games/:slug`, `/guides`, `/faq`, `/contact`, `/success`, 404) |
| `src/pages/` | One component per page |
| `src/components/` | Header (with the mobile menu), footer, layouts, skip link, head/scroll helpers |
| `src/site.ts` | Email, nav links, share image: shared site details |
| `src/seo.ts` | Per-page title/description/Open Graph tags, plus the JSON-LD (organization, offer catalog without prices, FAQ schema) |
| `src/data/games.ts` | The four games. Each becomes a page at `/games/<slug>` |
| `src/data/bots.ts` | Categories, audiences (competitive / casual) and every bot, including the generated per-game bots. Each becomes a page at `/bots/<slug>` |
| `src/data/faqs.ts` | FAQ questions and answers. Feeds both the FAQ page and its `FAQPage` JSON-LD |
| `src/index.css` | Tailwind entry plus the shared component classes (`btn-primary`, `card`, `pricing-*`, `svc-*`, …) |
| `scripts/prerender.ts` | Runs after `vite build`. Renders each route to `dist/<route>/index.html` and `dist/404.html` |
| `public/` | Copied to `dist/` as-is: `assets/`, `_redirects`, `robots.txt`, `sitemap.xml`, `CNAME` |
| `functions/api/contact.ts` | Contact form handler. Validates the form and sends it with Resend |
| `server/index.ts` | The one server for the host (Render): static pages, redirects, hostnames, contact form, checkout and the Stripe webhook |


## How to update content

- **Email, nav links:** `src/site.ts`. The header, footer, and contact page all pick up changes.
- **Games:** `src/data/games.ts`. Add an entry and it gets its own page, sitemap entry and links.
- **Bots:** `src/data/bots.ts`. Add a bot to `LISTINGS`, or add a game to `BOT_SPECS` to generate its competitive and casual bots. Bots marked `Coming soon` have no buy or try button; set `status` and `tryUrl` when one launches. Only list things that really exist, and only things Circuit11 itself makes.
- **FAQ:** edit `src/data/faqs.ts`. The page and the structured data both update.
- **Guides:** `src/data/seo/guides.ts`.
- **Page titles / descriptions / social previews:** `PAGES` in `src/seo.ts`.

### Adding a page

1. Create `src/pages/NewPage.tsx`.
2. Add a `<Route>` in `src/App.tsx`.
3. Add an entry to `PAGES` in `src/seo.ts`.
4. Add it to `ROUTES` in `scripts/prerender.ts` and to `STATIC_SITEMAP` in `src/data/seo/registry.ts`.

## Styling

Tailwind is now compiled at build time from `tailwind.config.ts` (cyan `brand`, graphite `ink`, red-orange `signal`; Rajdhani headings, Inter body), so **any Tailwind class works**. You no longer have to reuse classes that already appear on the page. Shared component styles live in `src/index.css`.

## Contact form & lead alerts

`src/pages/Contact.tsx` posts JSON to `/api/contact`, which is handled by `functions/api/contact.ts`. The function validates the submission, then sends two emails through [Resend](https://resend.com): a notification to you (reply-able straight to the sender, with the topic they picked in the subject) and a best-effort confirmation to the sender. Only name, email and message are required. The `_gotcha` field is a honeypot for bots.

Required environment variables (Render secrets):

| Name | Type | Notes |
|------|------|-------|
| `RESEND_API_KEY` | secret | from resend.com/api-keys |
| `RESEND_FROM` | var | sender address. **Must be on a domain verified in Resend**, or every send fails |
| `CONTACT_TO` | var | where leads go (defaults to `ggriffith@circuit11.com`) |

## Deployment (Render)

> **Automation:** once `RENDER_DEPLOY_HOOK_URL` is set, pushes to `main` run the tests, trigger a Render deploy, then check `/healthz`. See [docs/workflows.md](docs/workflows.md).

The site is the `circuit11` web service in `render.yaml` (a Docker service built from `Dockerfile`: `npm run build` and `npm run build:server`, shipping only `dist/` and `dist-server/`). Plain settings live in `render.yaml`; secrets are entered once in the Render dashboard.

1. Render dashboard > **New > Blueprint** > pick this repo. Fill in the secrets it asks for (`RESEND_API_KEY`, `RESEND_FROM`, `DATABASE_URL`, `ORDER_EMAIL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`).
2. Service > **Settings > Deploy Hook**: copy the URL into a GitHub secret named `RENDER_DEPLOY_HOOK_URL`.
3. Test on the `onrender.com` address first: `/healthz`, a contact-form send, and a test purchase.
4. **Verify the client-IP header** (see `render.yaml`): send the contact form 6 times from one browser; the 6th must be refused, and a different network must still get through. If everyone is blocked together, `CLIENT_IP_HEADER` is wrong.
5. Cut over: add `circuit11.com` and `www.circuit11.com` under **Settings > Custom Domains**, change the DNS records at your registrar to what Render shows, point the Stripe webhook URL at the same domain (it doesn't change), and only then shut down the Fly app.

### Stripe webhook events

The endpoint `https://circuit11.com/api/stripe/webhook` must receive these events (Stripe dashboard > Developers > Webhooks):
`checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `charge.refunded`, and for BotGuard subscriptions
`customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`.

BotGuard (the Discord bot in `tools/botguard`) starts its own Checkout sessions tagged with the Discord server id. The webhook is the only thing that switches a server to Pro (until the subscription's period end plus 3 days) or back to Free. It upserts the billing columns of the bot's `guild_settings` table, which lives in the same Postgres database as `orders` (the bot creates the table when it starts).

`fly.toml` stays in the repo until the cutover is done, so you can roll back by pointing DNS at Fly again; delete it afterwards.

`server/index.ts` replaces what Cloudflare Pages used to do:

- **Clean URLs:** `/faq` serves `dist/faq/index.html`; unknown paths get `dist/404.html` with a 404.
- **Redirects:** reads `dist/_redirects` (copied from `public/_redirects`), first matching rule wins.
- **Old domain:** requests for any host in `REDIRECT_HOSTS` (by default `www.circuit11.com`, `devforgeict.com`, `www.devforgeict.com`, `prairiewebstudio.com`, `www.prairiewebstudio.com`) get a 301 to `https://circuit11.com` with the same path. Point those domains at the Fly app and add certs for them to make this work.
- **Contact form:** `POST /api/contact` runs `functions/api/contact.ts` unchanged.
- **Health check:** `GET /healthz`.
- Gzip, cache headers, and basic security headers.

## No dashboard

There is no operator dashboard, sign-in or admin API: the server only serves the site, the contact form, checkout and the Stripe webhook. Look at orders and payments in the Stripe dashboard. The webhook still saves each paid order to the database and emails `ORDER_EMAIL`.

| Variable | Notes |
|----------|-------|
| `DATABASE_URL` | Neon Postgres. Orders are recorded only when this is set |
| `ORDER_EMAIL` | Where new-order notices go (`OPERATOR_EMAIL` is still read if this is unset) |
| `TRUST_PROXY`, `CLIENT_IP_HEADER` | Real visitor address for rate limits (see `render.yaml`) |
