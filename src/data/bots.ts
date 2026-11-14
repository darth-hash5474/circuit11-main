// The Circuit11 bot catalog: AI bots sold by Circuit11 only (CS2, League of Legends, VALORANT, Marvel Rivals). Each entry becomes a real, prerendered,
// indexable page at /bots/<slug>. Only list things that really exist: no placeholder products. There are no third-party sellers.
// To add a bot, add an entry to LISTINGS below. A category with no bots yet shows "Nothing here yet."
import type { Faq } from './seo/types';

/** Checkout is closed until this is true: while it is false there are no cart buttons and /api/checkout refuses. Flip it
 *  once a listing has a price (priceCents / monthlyCents) and Stripe is configured on the server. */
export const SHOP_OPEN = true;

/** Stripe product tax code sent with every checkout item (Stripe's Managed Payments refuses items without one).
 *  txcd_10103001 = software as a service, business use. Override per listing with `taxCode`. Confirm the right code for each
 *  product at https://docs.stripe.com/tax/tax-categories. */
/** Adds BotGuard to a Discord server (Application ID is public). Permissions: View Channels, Send Messages, Embed Links,
 *  Read Message History, Connect, Move Members. */
export const BOTGUARD_INVITE_URL =
  'https://discord.com/oauth2/authorize?client_id=1570945145397055600&permissions=17910784&scope=bot%20applications.commands';

export const DEFAULT_TAX_CODE = 'txcd_10103001';

export interface Category {
  slug: string;
  name: string;
  blurb: string;
}

export type Audience = 'competitive' | 'casual' | 'all';
export const AUDIENCES: { slug: Audience; name: string; blurb: string }[] = [
  { slug: 'competitive', name: 'Competitive', blurb: 'Leagues, tournaments, scrims and teams. Strict rules, scheduling and results.' },
  { slug: 'casual', name: 'Casual', blurb: 'Friends, clubs and open communities. New-player help, etiquette and finding a group.' },
];

export interface Listing {
  slug: string;
  part: string; // silkscreen-style part number, "AI-01"
  name: string;
  category: string; // Category slug
  games: string[]; // Game slugs it supports
  audience: Audience; // who it is tuned for
  maker: string; // always 'Circuit11'
  status: string; // "Live" | "Early access"
  title: string;
  description: string;
  h1: string;
  lede: string;
  what: string[]; // what it does
  bestFor: string[]; // who gets the most out of it
  price?: string; // shown on the page, only where one is real
  priceCents?: number; // one-time, in US cents. A listing with no price cannot be put in the cart.
  monthlyCents?: number; // US cents per month
  billing?: string; // "Free to start" | "Monthly" | "One-time"
  tryUrl?: string; // where to try or buy it when it is hosted elsewhere
  tryLabel?: string;
  demoUrl?: string;
  faqs: Faq[];
  /** A temporary item for testing checkout: kept out of the sitemap, search results and structured data. Delete it when done. */
  testOnly?: boolean;
  taxCode?: string; // Stripe product tax code; defaults to DEFAULT_TAX_CODE
}

export const CATEGORIES: Category[] = [
  { slug: 'matchmaking', name: 'Matchmaking & lobbies', blurb: 'Discord bots that run pickup lobbies for your community: queue, ready check, fair teams and ratings.' },
  { slug: 'coaching', name: 'AI coaching & review', blurb: 'Review your demos, VODs and replays for positioning, economy and habits to fix. For prep, never for use during a match.' },
  { slug: 'scouting', name: 'Scouting & opponent prep', blurb: 'Study the next opponent: their maps, drafts, compositions and tendencies, boiled down before you queue.' },
  { slug: 'team', name: 'Team ops & scrims', blurb: 'Keep rosters, schedules, scrim notes and practice plans in one place so the team spends time playing.' },
  { slug: 'league', name: 'League & tournament ops', blurb: 'Sign-ups, rules questions, check-ins, rulings and results, handled so organizers do not have to be online all night.' },
  { slug: 'community', name: 'Community assistants', blurb: 'Assistants that answer the repeat questions from players, captains and fans, any hour of the day.' },
  { slug: 'data', name: 'Stats, models & APIs', blurb: 'Match data, models and APIs for esports analysis.' },
];


export const LISTINGS: Listing[] = [];

// Game bots: one game and one audience each. Each starts from a template of the questions that
// community asks, and the organizer adds their own rules. They are listed as "Coming soon" until they are live,
// so nothing here claims to exist before it does. Flip `status` and set `tryUrl` as each one launches.
interface BotSpec {
  game: string;
  name: string;
  comp: { terms: string; asks: string[] };
  casual: { terms: string; asks: string[] };
}
const BOT_SPECS: BotSpec[] = [
  {
    game: 'cs2', name: 'CS2',
    comp: { terms: 'map vetoes, forfeits, check-ins, substitutes and match reporting', asks: ['How does the map veto work and who picks first?', 'What happens if a player is late or a team forfeits?', 'How do I report a score or raise a dispute?'] },
    casual: { terms: 'getting started, game modes, finding a group and server etiquette', asks: ['I am new to CS2. Where do I start?', 'How do I find people to play with?', 'What are the rules of this server?'] },
  },
  {
    game: 'league-of-legends', name: 'League',
    comp: { terms: 'draft rules, eligibility, substitutes, scheduling and results', asks: ['What are the draft and ban rules?', 'Who is eligible, and can a team use a substitute?', 'How do I reschedule a match?'] },
    casual: { terms: 'new-player basics, roles, finding a duo or group and community etiquette', asks: ['I am new to League. Which role should I try?', 'How do I find a duo or a group?', 'What are the rules of this community?'] },
  },
  {
    game: 'valorant', name: 'VALORANT',
    comp: { terms: 'map picks, forfeits, rosters, check-ins and match reporting', asks: ['How do map picks work?', 'What are the roster and eligibility rules?', 'How do I report a result or dispute one?'] },
    casual: { terms: 'getting started, agents, finding a group and community etiquette', asks: ['I am new to VALORANT. Where do I start?', 'How do I find a group to play with?', 'What are the rules of this community?'] },
  },
  {
    game: 'marvel-rivals', name: 'Marvel Rivals',
    comp: { terms: 'cup brackets, sign-ups, check-ins, rosters and match reporting', asks: ['How do I sign up my team for the cup?', 'What are the roster and check-in rules?', 'How do I report a result or dispute one?'] },
    casual: { terms: 'getting started, finding a group, game modes and community etiquette', asks: ['I am new to Marvel Rivals. Where do I start?', 'How do I find people to play with?', 'What are the rules of this community?'] },
  },
];

function bot(spec: BotSpec, audience: 'competitive' | 'casual', n: number): Listing {
  const comp = audience === 'competitive';
  const t = comp ? spec.comp : spec.casual;
  const kind = comp ? 'League Desk' : 'Community Guide';
  const name = `${spec.name} ${kind}`;
  return {
    slug: `${spec.game}-${comp ? 'league-desk' : 'community-guide'}`,
    part: `AI-${String(n).padStart(2, '0')}`,
    name,
    category: comp ? 'league' : 'community',
    games: [spec.game],
    audience,
    maker: 'Circuit11',
    status: 'Coming soon',
    title: `${name}: ${comp ? 'Competitive' : 'Casual'} ${spec.name} Bot`,
    description: `${name} is an AI bot for ${comp ? 'competitive' : 'casual'} ${spec.name} ${comp ? 'leagues and teams' : 'clubs and communities'}. Answers from your own ${comp ? 'rules' : 'info'}, day or night, and hands the rest to you.`,
    h1: `${name}: the ${comp ? 'competitive' : 'casual'} ${spec.name} bot`,
    lede: comp
      ? `Built for organizers who run ${spec.name} leagues, cups and teams. It starts with a template for the questions players ask about ${t.terms}, and you add your own rules.`
      : `Built for friendly ${spec.name} communities and clubs. It starts with a template for the questions newcomers ask about ${t.terms}, and you add your own info.`,
    what: [
      `Answers questions about ${t.terms}`,
      'Starts from a template, then answers from the rules and info you give it',
      'Always tells people it is an AI',
      comp ? 'Hands disputes, rulings and penalties to an organizer by email' : 'Hands anything it cannot answer to a moderator by email',
      'Runs on your site with one line of code, or on its own hosted chat page',
    ],
    bestFor: comp
      ? [`${spec.name} league and tournament organizers`, 'Team managers who field the same questions every week', 'Communities with strict rules and a schedule']
      : [`${spec.name} clubs, servers and friend groups`, 'Moderators who answer the same new-player questions', 'Communities that want a friendly front door'],
    price: 'Pricing posted at launch', billing: 'Free to start',
    faqs: [
      { question: 'Is this bot available yet?', answer: `Not yet. ${name} is coming soon. You can request early access and we will let you know when it opens.` },
      { question: 'What would it be asked?', answer: `Questions like: ${t.asks.join(' ')}` },
    ],
  };
}

LISTINGS.push(
  {
    slug: 'botguard', part: 'AI-00', name: 'BotGuard', category: 'matchmaking', games: ['cs2'], audience: 'casual', maker: 'Circuit11', status: 'Early access',
    title: 'BotGuard: 10-Player CS2 Matchmaking for Discord',
    description: 'BotGuard is a Discord bot that runs 10-player CS2 lobbies: queue, ready check, balanced 5v5 teams, voice moving and rated results. Free to add, Pro for more.',
    h1: 'BotGuard: balanced 5v5 lobbies, run by a Discord bot',
    lede: 'Players queue in your Discord server, ready up, and BotGuard splits them into two teams as close to even as the numbers allow, moves them into voice and keeps a rating for every player.',
    what: [
      'Runs a 10-player queue with a ready check that drops anyone who goes AFK',
      'Splits the 10 into two teams with the closest possible win chance, using each player\'s skill rating',
      'Can take player role preferences into account so a team is not stacked with one role',
      'Moves each team into its own voice channel, then back to the lobby when the match ends',
      'Confirms results by admin click or a 6-of-10 player vote, then updates every rating and the leaderboard',
    ],
    bestFor: ['CS2 community servers that run their own 10-man lobbies', 'League and scrim organizers who balance teams by hand today', 'Admins who want fair teams and a leaderboard without a spreadsheet'],
    price: 'Free to add. Pro $8/month or $80/year, 14-day free trial', billing: 'Free tier + monthly Pro',
    // The bot is added to a Discord server, and Pro is bought from inside Discord with /upgrade (not from the cart).
    tryUrl: BOTGUARD_INVITE_URL, tryLabel: 'Add to Discord',
    faqs: [
      { question: 'Is BotGuard available yet?', answer: 'It is in early access. You can add it to your Discord server now. The Free tier covers one queue with fair teams and ratings, and Pro adds role-weighted balancing, automatic voice moving, tunable ratings and multiple queues.' },
      { question: 'How do I upgrade to Pro?', answer: 'An admin runs /upgrade in the server and pays on Stripe: $8 a month or $80 a year, with the first 14 days free. /billing opens the page to manage or cancel it.' },
      { question: 'Does it work during a match?', answer: 'No. BotGuard runs the lobby before the match and records the result after it. It never reads or acts on the game itself.' },
      { question: 'Which games does it support?', answer: 'Counter-Strike 2 (5v5) first. Other games are planned and will be announced when they are ready.' },
    ],
  },
  ...BOT_SPECS.map((s, i) => bot(s, 'competitive', 1 + i * 2)),
  ...BOT_SPECS.map((s, i) => bot(s, 'casual', 2 + i * 2)),
);

export const listingPath = (slug: string) => `/bots/${slug}`;
export const findListing = (slug?: string) => LISTINGS.find((l) => l.slug === slug);
export const findCategory = (slug?: string) => CATEGORIES.find((c) => c.slug === slug);
