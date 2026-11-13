# Circuit11: esports AI marketplace, build notes

Circuit11 is a fully remote, **self-serve** marketplace of AI bots and tools for competitive and casual gaming communities in
CS2, League of Legends, VALORANT and Marvel Rivals. The previous business (custom websites, ready-made site templates, local
Wichita/Kansas SEO pages, Zoom calls) has been removed.

## Rules of the business

- **Zero communication.** No sales calls, no meetings, no custom quotes. Everything is a form, a free tier or a posted price, and email for support (one business day).
- **Prep, review and operations only.** Nothing that acts or gives live information during a match. Listings must follow the game publisher's rules and the rules of the leagues they serve.
- **Be honest about what exists.** Bots that are not live are listed as `Coming soon` with no buy or try button, only "Request early access".
- **Independent.** The footer states that Circuit11 is not affiliated with Valve, Riot Games, NetEase Games or Marvel.

## Structure

| Path | What it is |
|---|---|
| `/` | Home: pick a game, pick a role, competitive vs casual, featured, field manuals |
| `/games`, `/games/:slug` | One page per game (`src/data/games.ts`), with its bots split into competitive and casual |
| `/marketplace`, `/marketplace/:slug` | Listings by category (`src/data/marketplace.ts`) |
| `/sell` | How makers list a tool (submit by form, reviewed by email) |
| `/guides` | Field manuals (`src/data/seo/guides.ts`) |
| `/ai-assistant` | Circuit11 AI, the engine under the game bots |
| `/contact` | Support and submissions form, sent through Resend |

## Bots

Each game has two bots generated from `BOT_SPECS`: a **League Desk** (competitive: rules, check-ins, forfeits, results) and a
**Community Guide** (casual: new-player help, finding a group, etiquette). Each starts from a template of the questions that
community asks, and the organizer adds their own rules on top of Circuit11 AI.

## Payments

On-site checkout is closed (`SHOP_OPEN = false` in `src/data/marketplace.ts`). The cart and Stripe checkout code stay in place and sell
`listing` items by price from the catalog; set `priceCents` or `monthlyCents` on a listing and flip `SHOP_OPEN` to turn it on.

## Open decisions

- Pricing for the game bots, and what the free tier includes.
- Listing terms and payouts for third-party makers.
- When each bot launches (flip `status`, set `tryUrl`).
- Refunds and sales tax once checkout opens.
