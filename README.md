# Circuit11: AI bots & tools for competitive gaming

The site for Circuit11, a fully remote, self-serve store for Circuit11's own AI bots and tools (sold by subscription, no third-party sellers) for competitive and casual gaming communities in **CS2, League of Legends, VALORANT and Marvel Rivals**. There are no calls or meetings: everything is a form and email. It lists game-specific bots (competitive for leagues and teams, casual for clubs and communities) plus Circuit11 AI, the company's own assistant. It's a **React app** (Vite + React Router + Tailwind CSS) that gets **prerendered to static HTML** at build time. Every page ships its real content and SEO tags, and React takes over in the browser. It's hosted on Fly.io behind one Node server (`server/index.ts`, Hono) that serves the pages, applies the redirects, forwards old hostnames, runs the contact form handler (`functions/api/contact.ts`, which sends the message through Resend) and hosts the private operator dashboard.

## Quick start

```bash
npm install
npm run dev       # dev server with hot reload (client-rendered, no prerender)
npm run typecheck # type-check the app, scripts, configs, and Pages Function
npm run build     # typecheck + production build + prerender -> dist/
npm run preview   # serve dist/ locally (no contact form)
npm run build:server && npm start   # the real production bundle on :8080, contact form included
```

`npm start` needs `RESEND_API_KEY` and `RESEND_FROM` in the environment for the contact form to actually send. In production the dashboard only turns on when `DATABASE_URL`, `DATA_KEY` and `OPERATOR_EMAIL` are also set; without them the site and contact form run normally and the log says which variables are missing.

## Project layout

| Path | What it is |
|------|------------|
| `index.html` | Vite HTML template. Holds the site-wide `<head>` tags; per-page tags are injected at `<!--app-head-->` |
| `src/main.tsx` | Browser entry. Hydrates the prerendered HTML |
| `src/entry-server.jsx` | Build-time entry used by the prerender script |
| `src/App.tsx` | Routes (`/`, `/bots`, `/bots/:slug`, `/games`, `/games/:slug`, `/guides`, `/ai-assistant`, `/faq`, `/contact`, `/success`, 404) |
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
| `server/index.ts` | The one server for the host (Render): static pages, redirects, hostnames, contact form, dashboard API |


## How to update content

- **Email, nav links:** `src/site.ts`. The header, footer, and contact page all pick up changes.
- **Games:** `src/data/games.ts`. Add an entry and it gets its own page, sitemap entry and links.
- **Bots:** `src/data/bots.ts`. Add a bot to `LISTINGS`, or add a game to `BOT_SPECS` to generate its competitive and casual bots. Bots marked `Coming soon` have no buy or try button; set `status` and `tryUrl` when one launches. Only list things that really exist, and only things Circuit11 itself makes.
- **Circuit11 AI (our assistant software):** `src/pages/AiAssistant.tsx`. Keep its "working today" and "still on the workbench" lists in line with what ai.circuit11.com really does.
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

1. Render dashboard > **New > Blueprint** > pick this repo. Fill in the secrets it asks for (`RESEND_API_KEY`, `RESEND_FROM`, `DATABASE_URL`, `DATA_KEY`, `OPERATOR_EMAIL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`).
2. Service > **Settings > Deploy Hook**: copy the URL into a GitHub secret named `RENDER_DEPLOY_HOOK_URL`.
3. Test on the `onrender.com` address first: `/healthz`, a contact-form send, and the dashboard sign-in.
4. **Verify the client-IP header** (see `render.yaml`): send the contact form 6 times from one browser; the 6th must be refused, and a different network must still get through. If everyone is blocked together, `CLIENT_IP_HEADER` is wrong.
5. Cut over: add `circuit11.com` and `www.circuit11.com` under **Settings > Custom Domains**, change the DNS records at your registrar to what Render shows, point the Stripe webhook URL at the same domain (it doesn't change), and only then shut down the Fly app.

`fly.toml` stays in the repo until the cutover is done, so you can roll back by pointing DNS at Fly again; delete it afterwards.

`server/index.ts` replaces what Cloudflare Pages used to do:

- **Clean URLs:** `/faq` serves `dist/faq/index.html`; unknown paths get `dist/404.html` with a 404.
- **Redirects:** reads `dist/_redirects` (copied from `public/_redirects`), first matching rule wins.
- **Old domain:** requests for any host in `REDIRECT_HOSTS` (by default `www.circuit11.com`, `devforgeict.com`, `www.devforgeict.com`, `prairiewebstudio.com`, `www.prairiewebstudio.com`) get a 301 to `https://circuit11.com` with the same path. Point those domains at the Fly app and add certs for them to make this work.
- **Contact form:** `POST /api/contact` runs `functions/api/contact.ts` unchanged.
- **Health check:** `GET /healthz`.
- Gzip, cache headers, and basic security headers.

## Operator dashboard (private)

`/dashboard` is a private launchpad of links to your tools (Fly, Stripe, GitHub, Circuit11 AI operator). You can add, edit and delete links. It is served by the Node backend in `server/` (Hono + Postgres) and is not linked from the site, is `noindex`, and is disallowed in `robots.txt`.

**Sign-in has three steps, and no password.**
1. Enter your email. A one-time 8-character code is sent to `OPERATOR_EMAIL` only (any other address gets the same on-screen answer and nothing is sent). It works once, expires in 10 minutes, and five wrong guesses burn it.
2. Enter the code. That starts a session that is still **locked** (30 minutes to finish).
3. Enter your **access key** (`dfk_...`). That unlocks the dashboard for 12 hours.

The access key is shown once when it is made and stored only as a hash. It **expires after 20 days** (`KEY_TTL_DAYS`); an open session locks the moment it expires, and the dashboard warns you from 5 days out. While unlocked you can **Rotate key**. If you lose it or it expires, **create a new one** after the emailed code. Every rotation or reset signs out all other sessions and emails a notice. Five wrong keys lock the account for 15 minutes. Because the emailed code alone is enough to reset a lost key, protect that mailbox with two-step verification.

**Bridge to other apps.** Once unlocked, `SSO_APPS` lists the apps you can open with one click. The server signs a token (HMAC-SHA256, 60 seconds, single use, one secret per app, session capped at 8 hours and never past the key's expiry) and the app starts its own session. The outreach tool uses this; see its README. Each app gets its own secret.

Environment (see `server/config.ts`):

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres/Neon connection string. If unset (dev only), an embedded database is used in `.data/` |
| `DATA_KEY` | 32 random bytes, base64. Required in production. Generate: `openssl rand -base64 32` |
| `OPERATOR_EMAIL` | The one address that can sign in. Required in production |
| `RESEND_API_KEY`, `RESEND_FROM` | Send the codes and notices. Required in production. In development the code is printed to the console instead |
| `KEY_TTL_DAYS` | Access key lifetime. Default 20 |
| `SSO_APPS` | JSON of apps and secrets: `{"outreach":{"url":"https://devforge-outreach.fly.dev/sso","secret":"<40+ chars>"}}` |
| `COOKIE_SECURE`, `TRUST_PROXY` | Set both to `1` behind HTTPS and a proxy |
| `CLIENT_IP_HEADER` | With `TRUST_PROXY=1`: the one header the host sets to the real visitor address (Render: `cf-connecting-ip`). Unset keeps the old Fly behaviour |

The first sign-in has no key yet, so after the code you are offered **Create your access key**. Emergency tools (run where `DATABASE_URL` is set):

    npm run operator -- status            # who can sign in and when the key expires
    npm run operator -- revoke-sessions   # sign everyone out
    npm run operator -- revoke-key        # delete the key; the next sign-in creates a new one

Run locally: `npm run build`, then `npm run start:app`. Tests: `npm test` (embedded Postgres, no setup).

**Production:** `npm start` runs the same server as `npm run start:app` from a single bundle (`dist-server/server.mjs`, built by `npm run build:server`; the Dockerfile does both). The old dependency-free `server/server.ts` is gone.
