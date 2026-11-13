# Circuit11 - Wichita, KS Web Studio & Software

The marketing site for Circuit11, a Wichita, KS web studio that builds custom websites and web apps and also makes its own software (Circuit11 AI, an AI assistant for small-business websites). It's a **React app** (Vite + React Router + Tailwind CSS) that gets **prerendered to static HTML** at build time. Every page ships its real content and SEO tags, and React takes over in the browser. It's hosted on Fly.io behind one Node server (`server/index.ts`, Hono) that serves the pages, applies the redirects, forwards old hostnames, runs the contact form handler (`functions/api/contact.ts`, which sends the lead through Resend) and hosts the private operator dashboard.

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
| `src/App.tsx` | Routes (`/`, `/services`, `/ai-assistant`, `/faq`, `/contact`, `/success`, 404) |
| `src/pages/` | One component per page |
| `src/components/` | Header (with the mobile menu), footer, layouts, skip link, head/scroll helpers |
| `src/site.ts` | Phone, email, nav links, hero image: shared business details |
| `src/seo.ts` | Per-page title/description/Open Graph tags, plus the JSON-LD (business info, offer catalog without prices, FAQ schema) |
| `src/data/faqs.ts` | FAQ questions and answers. Feeds both the FAQ page and its `FAQPage` JSON-LD |
| `src/index.css` | Tailwind entry plus the shared component classes (`btn-primary`, `card`, `pricing-*`, `svc-*`, …) |
| `scripts/prerender.ts` | Runs after `vite build`. Renders each route to `dist/<route>/index.html` and `dist/404.html` |
| `public/` | Copied to `dist/` as-is: `assets/`, `_redirects`, `robots.txt`, `sitemap.xml`, `CNAME` |
| `functions/api/contact.ts` | Contact form handler. Validates the form and sends it with Resend |
| `server/index.ts` | The one server for Fly.io: static pages, redirects, hostnames, contact form, dashboard API |

## Demo sites

The Services page links to each demo through `/demo/<name>` (`/demo/plumbing`, `/demo/construction`, `/demo/booking`), never to a demo's own hostname. Each path is a 302 redirect in `public/_redirects`, so if a demo moves, change its target there and nothing else. `robots.txt` keeps `/demo/` out of search results.

## How to update content

- **Email, nav links:** `src/site.ts`. The header, footer, and contact page all pick up changes.
- **Business hours / service area:** `src/pages/Contact.tsx` (visible) and `openingHoursSpecification` in `src/seo.ts` (JSON-LD).
- **Services & plans:** `src/pages/Services.tsx` (plan cards, comparison table, chooser cards) and the `OFFERS` list in `src/seo.ts`. Prices are intentionally not shown anywhere on the site or in the structured data.
- **Circuit11 AI (our AI assistant software):** `src/pages/AiAssistant.tsx`. Keep its "working today" and "still on the workbench" lists in line with what ai.circuit11.com really does. The meeting policy (Zoom only, in person only in Wichita when truly needed) lives in `src/components/HowWeMeet.tsx`.
- **FAQ:** edit `src/data/faqs.ts`. The page and the structured data both update.
- **Page titles / descriptions / social previews:** `PAGES` in `src/seo.ts`.

### Adding a page

1. Create `src/pages/NewPage.tsx`.
2. Add a `<Route>` in `src/App.tsx`.
3. Add an entry to `PAGES` in `src/seo.ts`.
4. Add it to `ROUTES` in `scripts/prerender.ts` and to `public/sitemap.xml`.

## Styling

Tailwind is now compiled at build time from `tailwind.config.ts` (brand/ink colours, shadows), so **any Tailwind class works**. You no longer have to reuse classes that already appear on the page. Shared component styles live in `src/index.css`.

## Contact form & lead alerts

`src/pages/Contact.tsx` posts JSON to `/api/contact`, which is handled by `functions/api/contact.ts`. The function validates the submission, then sends two emails through [Resend](https://resend.com): a lead notification to you (reply-able straight to the customer) and a best-effort confirmation to the customer. The `_gotcha` field is a honeypot for bots.

Required environment variables (Fly secrets):

| Name | Type | Notes |
|------|------|-------|
| `RESEND_API_KEY` | secret | from resend.com/api-keys |
| `RESEND_FROM` | var | sender address. **Must be on a domain verified in Resend**, or every send fails |
| `CONTACT_TO` | var | where leads go (defaults to `ggriffith@circuit11.com`) |

## Deployment (Fly.io)

> **Automation:** pushes to `main` deploy this site after the tests pass, a *Deploy all* button deploys all three Circuit11 apps, and a health check watches them. See [docs/workflows.md](docs/workflows.md). From a terminal, `npm run deploy:all` does the same.

The app is `devforgeict` on Fly (`fly.toml`, `Dockerfile`). The Docker build runs `npm run build` and `npm run build:server`, then ships only `dist/` and `dist-server/`.

```bash
fly deploy                          # build and release
fly secrets set RESEND_API_KEY=re_... RESEND_FROM="Circuit11 <contact@circuit11.com>"
fly certs add circuit11.com       # then add the DNS records it prints at your registrar
fly certs add www.circuit11.com
```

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

The first sign-in has no key yet, so after the code you are offered **Create your access key**. Emergency tools (run where `DATABASE_URL` is set):

    npm run operator -- status            # who can sign in and when the key expires
    npm run operator -- revoke-sessions   # sign everyone out
    npm run operator -- revoke-key        # delete the key; the next sign-in creates a new one

Run locally: `npm run build`, then `npm run start:app`. Tests: `npm test` (embedded Postgres, no setup).

**Production:** `npm start` runs the same server as `npm run start:app` from a single bundle (`dist-server/server.mjs`, built by `npm run build:server`; the Dockerfile does both). The old dependency-free `server/server.ts` is gone.
