// The games Circuit11 covers. Each one becomes its own page at /games/<slug> with its own title, description and
// structured data. Add an entry here and it is built, linked, listed in the sitemap and shown on the home page.
// Keep claims general and true: describe how the game works and what players and organizers do, never invent stats.
import type { Faq } from './seo/types';

export interface Game {
  slug: string;
  name: string;
  short: string; // tag, "CS2"
  publisher: string;
  format: string; // "5v5 tactical shooter"
  title: string;
  description: string;
  h1: string;
  lede: string;
  players: string[]; // what competitive players want help with
  leagues: string[]; // what organizers of leagues and tournaments deal with
  limits: string; // an honest note about what AI can and cannot do here
  faqs: Faq[];
}

export const GAMES: Game[] = [
  {
    slug: 'cs2', name: 'Counter-Strike 2', short: 'CS2', publisher: 'Valve', format: '5v5 tactical shooter',
    title: 'AI Tools for CS2 Players, Teams & Leagues',
    description: 'AI tools for Counter-Strike 2: demo review, opponent scouting, economy and utility prep, and league admin that runs itself. Self-serve, no calls, free to try.',
    h1: 'AI tools for CS2 players, teams and leagues',
    lede: 'Rounds are won on economy, utility and information. Find tools that review your demos, scout your next opponent and take the admin off your league, all self-serve.',
    players: [
      'Review your own demos for positioning, trades and missed utility',
      'Spot economy mistakes: forced buys, bad saves, broken half-buys',
      'Scout an opponent\'s defaults, executes and map veto habits',
      'Build and organize your lineup and utility notebook',
    ],
    leagues: [
      'Answer the same rules, schedule and sign-up questions automatically',
      'Handle map veto rules, forfeits and reschedule requests consistently',
      'Keep rosters, check-ins and match reports organized',
      'Give players a clear place to ask before they open a ticket',
    ],
    limits: 'AI review is a second pair of eyes, not a coach. It can miss context a player in the round would see, so treat its notes as prompts to check against the demo. Tools must follow Valve\'s rules and your league\'s: nothing that gives an in-match advantage.',
    faqs: [
      { question: 'Can AI review my CS2 demos?', answer: 'Circuit11 bots and tools can read demo files and point out patterns such as positioning and economy. They are best used to find moments worth watching, then you check the demo yourself.' },
      { question: 'Are these tools allowed in matches?', answer: 'Circuit11 builds prep, review and league-admin tools only. Anything that gives a live advantage in a match, or breaks Valve or league rules, is something we do not make.' },
    ],
  },
  {
    slug: 'league-of-legends', name: 'League of Legends', short: 'LoL', publisher: 'Riot Games', format: '5v5 MOBA',
    title: 'AI Tools for League of Legends Players & Leagues',
    description: 'AI tools for League of Legends: VOD review, draft and matchup prep, scrim notes, and amateur league admin that runs itself. Self-serve and free to try.',
    h1: 'AI tools for League of Legends players and leagues',
    lede: 'Games are decided in draft, in wave states and at objectives. Find tools that review your VODs, prep your drafts and run your amateur league without a spreadsheet at midnight.',
    players: [
      'Review VODs for wave management, vision and objective timing',
      'Prep drafts: bans, counters and your team\'s comfort picks',
      'Keep scrim notes and a tracked list of habits to fix',
      'Scout the next opponent\'s drafts and tendencies',
    ],
    leagues: [
      'Answer rules, eligibility and schedule questions automatically',
      'Manage sign-ups, check-ins and substitute requests',
      'Keep a consistent record of results and disputes',
      'Cut the repeat questions in your community channels',
    ],
    limits: 'AI review of a League VOD is a starting point. It can misread a fight or a rotation without the full context of calls and vision. Tools must follow Riot Games\' policies and your league\'s rules: nothing that gives a live in-game advantage.',
    faqs: [
      { question: 'Can AI help me review my League games?', answer: 'Yes, as a second opinion. Tools can point to moments in a VOD or match data worth a second look. Use them to build a short list of habits to fix, not to replace a coach.' },
      { question: 'Can a league use these tools for admin?', answer: 'Yes. Rules, sign-up and schedule questions repeat constantly, which makes them a good fit for an assistant that answers from your own rules and hands the rest to an organizer.' },
    ],
  },
  {
    slug: 'valorant', name: 'VALORANT', short: 'VAL', publisher: 'Riot Games', format: '5v5 tactical shooter',
    title: 'AI Tools for VALORANT Players, Teams & Leagues',
    description: 'AI tools for VALORANT: VOD review, agent and composition prep, opponent scouting, and league admin that runs itself. Self-serve, no calls, free to try.',
    h1: 'AI tools for VALORANT players, teams and leagues',
    lede: 'Agents, abilities and economy make every round a puzzle. Find tools that review your VODs, prep your compositions and take the admin off your league.',
    players: [
      'Review VODs for ability usage, trades and site execution',
      'Plan agent compositions per map and track what works',
      'Scout an opponent\'s map picks, defaults and retake habits',
      'Track economy decisions across a map',
    ],
    leagues: [
      'Answer rules, scheduling and eligibility questions automatically',
      'Handle map picks, forfeits and reschedule requests consistently',
      'Keep rosters, check-ins and results organized',
      'Cut repeat questions from players and captains',
    ],
    limits: 'AI can summarize patterns but cannot see everything a player on the server sees. Check its notes against the VOD. Tools must follow Riot Games\' policies and your league\'s rules: nothing that gives a live in-game advantage.',
    faqs: [
      { question: 'What kinds of VALORANT tools are listed?', answer: 'Review and scouting tools for players and teams, and admin tools for leagues and communities. Everything is for prep and operations, not for use during a live match.' },
      { question: 'Do I need to be on a team?', answer: 'No. Solo players can use review and prep tools too, and leagues and community organizers can use the admin tools.' },
    ],
  },
  {
    slug: 'marvel-rivals', name: 'Marvel Rivals', short: 'MR', publisher: 'NetEase Games', format: '6v6 hero shooter',
    title: 'AI Tools for Marvel Rivals Players, Teams & Leagues',
    description: 'AI tools for Marvel Rivals: VOD review, hero and team-up prep, opponent scouting, and community league admin that runs itself. Self-serve and free to try.',
    h1: 'AI tools for Marvel Rivals players, teams and leagues',
    lede: 'Six heroes, team-up abilities and fast-changing metas. Find tools that review your matches, prep your hero picks and run your community league automatically.',
    players: [
      'Review VODs for positioning, ultimate usage and target priority',
      'Plan hero picks and team-up combinations for your roster',
      'Scout an opponent\'s compositions and tendencies',
      'Keep notes as the meta shifts between patches',
    ],
    leagues: [
      'Answer rules, scheduling and sign-up questions automatically',
      'Run community cups with consistent rulings and clear brackets',
      'Keep rosters, check-ins and match results organized',
      'Cut the repeat questions in your community channels',
    ],
    limits: 'The competitive scene is young and tools are early, so expect rough edges. AI notes are prompts to check against the VOD. Tools must follow the game publisher\'s rules and your league\'s: nothing that gives a live in-game advantage.',
    faqs: [
      { question: 'Is the Marvel Rivals scene big enough for league tools?', answer: 'Community leagues and cups are growing, and every one of them fields the same questions about rules, schedules and sign-ups. That repetitive work is what these tools are for.' },
      { question: 'Will tools keep up as the game changes?', answer: 'The page for each bot says plainly which game version it was last updated for, so you can see how current it is before you try it.' },
    ],
  },
];

export const gamePath = (slug: string) => `/games/${slug}`;
export const findGame = (slug?: string) => GAMES.find((g) => g.slug === slug);
