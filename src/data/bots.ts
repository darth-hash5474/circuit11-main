// The Circuit11 bot catalog: AI bots sold by Circuit11 only (CS2, League of Legends, VALORANT, Marvel Rivals). Each entry becomes a real, prerendered,
// indexable page at /bots/<slug>. Only list things that really exist: no placeholder products. There are no third-party sellers.
// To add a bot, add an entry to LISTINGS below. A category with no bots yet shows "Nothing here yet."
import { DESKFLYAI_DEMOS_URL, DESKFLYAI_URL } from '../site';
import type { Faq } from './seo/types';

/** Checkout is closed until this is true: while it is false there are no cart buttons and /api/checkout refuses. Flip it
 *  once a listing has a price (priceCents / monthlyCents) and Stripe is configured on the server. */
export const SHOP_OPEN = false;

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
}

export const CATEGORIES: Category[] = [
  { slug: 'coaching', name: 'AI coaching & review', blurb: 'Review your demos, VODs and replays for positioning, economy and habits to fix. For prep, never for use during a match.' },
  { slug: 'scouting', name: 'Scouting & opponent prep', blurb: 'Study the next opponent: their maps, drafts, compositions and tendencies, boiled down before you queue.' },
  { slug: 'team', name: 'Team ops & scrims', blurb: 'Keep rosters, schedules, scrim notes and practice plans in one place so the team spends time playing.' },
  { slug: 'league', name: 'League & tournament ops', blurb: 'Sign-ups, rules questions, check-ins, rulings and results, handled so organizers do not have to be online all night.' },
  { slug: 'community', name: 'Community assistants', blurb: 'Assistants that answer the repeat questions from players, captains and fans, any hour of the day.' },
  { slug: 'data', name: 'Stats, models & APIs', blurb: 'Match data, models and APIs for esports analysis.' },
];

const ALL_GAMES = ['cs2', 'league-of-legends', 'valorant', 'marvel-rivals'];

export const LISTINGS: Listing[] = [
  {
    slug: 'circuit11-ai', part: 'AI-01', name: 'Circuit11 AI', category: 'league', games: ALL_GAMES, audience: 'all', maker: 'Circuit11', status: 'Early access',
    title: 'Circuit11 AI: A Rules & Sign-Up Assistant for Leagues',
    description: 'Circuit11 AI answers your league and community questions from your own rules, schedule and sign-up info, day or night. It says it is an AI and hands the rest to you.',
    h1: 'Circuit11 AI: the assistant that answers your league\'s questions',
    lede: 'Teach it your rules, schedule, sign-up steps and policies. It answers players and captains around the clock, and anything it cannot answer goes to an organizer.',
    what: [
      'Answers questions from the rules, schedule and sign-up info you give it',
      'Always tells people it is an AI',
      'Hands disputes, rulings and anything sensitive to an organizer by email',
      'Works on a league or community website with one line of code',
      'Can run on its own hosted chat page if you have no site',
    ],
    bestFor: ['League and tournament organizers who answer the same questions every week', 'Team managers and community owners', 'Any CS2, League, VALORANT or Marvel Rivals community'],
    price: 'Free to build, test and put on your site', billing: 'Free to start',
    tryUrl: DESKFLYAI_URL, tryLabel: 'Build one free', demoUrl: DESKFLYAI_DEMOS_URL,
    faqs: [
      { question: 'Is Circuit11 AI finished?', answer: "Not yet, and we'd rather say so plainly. It works today and real organizations can use it, but it is in early access and improving every week. The Circuit11 AI page lists exactly what it can and cannot do." },
      { question: 'Does it make rulings?', answer: 'No. It answers from the rules you give it and hands anything that needs judgment, such as disputes and penalties, to a person.' },
    ],
  },
];

// Game bots: Circuit11 AI tuned for one game and one audience. Each starts from a template of the questions that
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
      { question: 'Is this bot available yet?', answer: `Not yet. ${name} is coming soon. You can ask for early access, or start today with the general Circuit11 AI assistant and teach it your own ${comp ? 'rules' : 'community info'}.` },
      { question: 'What would it be asked?', answer: `Questions like: ${t.asks.join(' ')}` },
    ],
  };
}

LISTINGS.push(
  ...BOT_SPECS.map((s, i) => bot(s, 'competitive', 2 + i * 2)),
  ...BOT_SPECS.map((s, i) => bot(s, 'casual', 3 + i * 2)),
);

export const listingPath = (slug: string) => `/bots/${slug}`;
export const findListing = (slug?: string) => LISTINGS.find((l) => l.slug === slug);
export const findCategory = (slug?: string) => CATEGORIES.find((c) => c.slug === slug);
