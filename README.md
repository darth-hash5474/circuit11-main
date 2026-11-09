# DevForge ICT - Wichita, KS Web Studio & Software

The marketing site for DevForge ICT, a Wichita, KS web studio that builds custom websites and web apps and also makes its own software (DeskFlyAI, an AI assistant for small-business websites). It's a **React app** (Vite + React Router + Tailwind CSS) that gets **prerendered to static HTML** at build time. Every page ships its real content and SEO tags, and React takes over in the browser. It's hosted on Fly.io behind a small dependency-free Node server (`server/server.ts`) that serves the pages, applies the redirects, and runs the contact form handler (`functions/api/contact.ts`), which sends the lead through Resend.

## Quick start

```bash
npm install
npm run dev       # dev server with hot reload (client-rendered, no prerender)
npm run typecheck # type-check the app, scripts, configs, and server
npm test          # server tests (node:test, in-memory Postgres via PGlite; no database needed)
npm run build     # typecheck + production build + prerender -> dist/
npm run preview   # serve dist/ locally (static only: no contact form, no dashboard API)
npm run build && npm run dev:server   # the real server: site, contact form, dashboard (see below)
```

`npm run dev:server` uses an embedded Postgres in `.data/` when `DATABASE_URL` isn't set, so nothing needs installing. Create the operator login with `npm run operator -- create you@example.com`, then sign in at `/dashboard`. Copy `.env.example` for the full list of settings (load it with `node --env-file=.env server/index.ts`).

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
| `src/pages/Dashboard.tsx` | The private operator dashboard (`/dashboard`): sign in, authenticator, Links and Messages tabs |
| `server/app.ts` | The HTTP app: contact form, operator API, redirects, static site |
| `server/contact.ts` | Contact form validation, storage and the Resend emails |
| `server/migrations.ts` | Database schema, applied in order at startup. Add new migrations to the end |
| `server/index.ts` | Production entry point (bundled to `dist-server/server.mjs` by `npm run build:server`) |

## Demo sites

The Services page links to each demo through `/demo/<name>` (`/demo/plumbing`, `/demo/construction`, `/demo/booking`), never to a demo's own hostname. Each path is a 302 redirect in `public/_redirects`, so if a demo moves, change its target there and nothing else. `robots.txt` keeps `/demo/` out of search results.

## How to update content

- **Email, nav links:** `src/site.ts`. The header, footer, and contact page all pick up changes.
- **Business hours / service area:** `src/pages/Contact.tsx` (visible) and `openingHoursSpecification` in `src/seo.ts` (JSON-LD).
- **Services & plans:** `src/pages/Services.tsx` (plan cards, comparison table, chooser cards) and the `OFFERS` list in `src/seo.ts`. Prices are intentionally not shown anywhere on the site or in the structured data.
- **DeskFlyAI (our AI assistant software):** `src/pages/AiAssistant.tsx`. Keep its "working today" and "still on the workbench" lists in line with what deskflyai.com really does. The meeting policy (Zoom only, in person only in Wichita when truly needed) lives in `src/components/HowWeMeet.tsx`.
- **FAQ:** edit `src/data/faqs.ts`. The page and the structured data both update.
- **Page titles / descriptions / social previews:** `PAGES` in `src/seo.ts`.

### Adding a page

1. Create `src/pages/NewPage.tsx`.
2. Add a `<Route>` in `src/App.tsx`.
3. Add an entry to `PAGES` in `src/seo.ts`.
4. Add it to `ROUTES` in `scripts/prerender.ts` and to `public/sitemap.xml`.

## Styling

Tailwind is now compiled at build time from `tailwind.config.ts` (brand/ink colours, shadows), so **any Tailwind class works**. You no longer have to reuse classes that already appear on the page. Shared component styles live in `src/index.css`.

## Contact form & messages

`src/pages/Contact.tsx` posts JSON to `POST /api/contact` (`server/app.ts`, `server/contact.ts`). The server validates and length-limits every field, rejects bodies over 32KB, and limits each address to 5 posts per 10 minutes (20 a day). The `_gotcha` field is a honeypot: a bot that fills it gets the normal "ok" answer and nothing is stored.

A valid message is **saved to Postgres first** (`contact_submissions`), then emailed as a best effort through [Resend](https://resend.com): a lead notification to `CONTACT_TO` (reply-able straight to the visitor) and a thank-you to the visitor. If email fails or isn't set up, the message is still saved and shows up in the dashboard. The sender's address is stored only as a keyed hash (HMAC with a key derived from `DATA_KEY`), never as the address itself.

Read them at `/dashboard` → **Messages**: unread count, mark read/unread, delete, and a Reply button that opens your mail app. The API behind it (`GET /api/contact-submissions`, `PATCH` and `DELETE /api/contact-submissions/:id`) works only after sign-in **and** an authenticator unlock.

### Environment variables

Set as Fly secrets (`fly secrets set NAME=value`) or in `fly.toml` `[env]` for the non-secret ones. `.env.example` lists them all.

| Name | Type | Notes |
|------|------|-------|
| `DATABASE_URL` | secret | Postgres connection string (Neon). **Required in production.** Never commit it. Without it (development only) an embedded database in `.data/` is used |
| `DATA_KEY` | secret | 32 random bytes, base64. **Required in production.** Encrypts the authenticator secret and keys the address hash. Changing it makes stored authenticator secrets unreadable and changes the address hashes |
| `TRUST_PROXY` | var | Set to `1` on Fly (already in `fly.toml`). Without it every visitor looks like the same address, so the contact limit would apply to everyone at once |
| `RESEND_API_KEY` | secret | from resend.com/api-keys. Email is sent only when this and `RESEND_FROM` are both set |
| `RESEND_FROM` | var | sender address. **Must be on a domain verified in Resend**, or every send fails |
| `CONTACT_TO` | var | where new-message emails go (defaults to `ggriffith@devforgeict.com`) |
| `CANONICAL_HOST`, `REDIRECT_HOSTS` | var | the real hostname, and the old ones that get a 301 to it |
| `REQUIRE_OPERATOR_MFA`, `MFA_WINDOW_S`, `COOKIE_SECURE`, `STATIC_DIR` | var | see the header of `server/config.ts` |

## Deployment (Fly.io)

The app is `devforgeict` on Fly (`fly.toml`, `Dockerfile`). The Docker build runs `npm run build` and `npm run build:server`, then ships only `dist/` and `dist-server/`.

```bash
fly deploy                          # build and release
fly secrets set DATABASE_URL="postgres://..." DATA_KEY="$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))")"
fly secrets set RESEND_API_KEY=re_... RESEND_FROM="contact@devforgeict.com"
fly certs add devforgeict.com       # then add the DNS records it prints at your registrar
fly certs add www.devforgeict.com
```

`server/index.ts` (bundled to `dist-server/server.mjs`) replaces what Cloudflare Pages used to do, and the server starts only if `DATABASE_URL` and `DATA_KEY` are set:

- **Clean URLs:** `/faq` serves `dist/faq/index.html`; unknown paths get `dist/404.html` with a 404. Files starting with `_` (like `_redirects`) are never served.
- **Redirects:** reads `dist/_redirects` (copied from `public/_redirects`), first matching rule wins.
- **Old domain:** requests for any host in `REDIRECT_HOSTS` (by default `www.devforgeict.com`, `prairiewebstudio.com`, `www.prairiewebstudio.com`) get a 301 to `https://devforgeict.com` with the same path. Point those domains at the Fly app and add certs for them to make this work.
- **Contact form and dashboard API:** `POST /api/contact`, and everything under `/api/` (see above).
- **Health check:** `GET /healthz`.
- Gzip, cache headers, and security headers (HSTS in production).

The database is migrated automatically at startup. The operator account is created from a shell where `DATABASE_URL` is set: `npm run operator -- create you@example.com`.
