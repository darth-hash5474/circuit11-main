import type { Guide } from './types';

export const GUIDES: Guide[] = [
  {
    slug: 'how-ai-vod-review-works',
    title: 'How AI VOD & Demo Review Works (and Where It Fails)',
    description:
      'How AI reviews CS2 demos and League, VALORANT and Marvel Rivals VODs, what it spots well, where it gets things wrong, and how to turn its notes into real improvement.',
    h1: 'How AI VOD and demo review works',
    published: '2026-11-13',
    updated: '2026-11-13',
    lede: 'AI review can watch more footage than any coach has time for. It is a strong second pair of eyes and a poor replacement for judgment. Here is how to use it well.',
    sections: [
      {
        heading: 'What the tools actually look at',
        body: [
          'Most review tools work from one of two sources: the recording itself (a VOD) or structured match data such as a CS2 demo file or a match history. From that they pick out patterns: where you die, how you spend your economy, when you use abilities, which objectives you contest.',
        ],
      },
      {
        heading: 'What AI review does well',
        list: [
          'Finding the rounds or moments worth watching in a long session',
          'Spotting repeated habits, like dying in the same spot or wasting the same ability',
          'Summarizing economy, trades and objective timing across many games',
          'Keeping a running list of things to fix between sessions',
        ],
        body: ['These are counting and pattern problems, which is where AI is strong.'],
      },
      {
        heading: 'Where it gets things wrong',
        body: [
          'AI does not hear your comms, know your game plan or see what your teammate saw. It can call a smart, deliberate off-angle a mistake. Treat every note as a prompt to go watch the moment, not as a verdict.',
        ],
      },
      {
        heading: 'Turning notes into improvement',
        body: ['Pick one habit per week, not ten.'],
        list: [
          'Let the tool flag moments, then watch them yourself',
          'Write the fix as a single rule you can remember in a round',
          'Re-check the next session to see whether the habit changed',
          'Keep the tool to prep and review, never use it during a match',
        ],
      },
    ],
    faqs: [
      { question: 'Is AI VOD review allowed?', answer: 'Reviewing footage after the match is fine. Anything that gives you live information or an advantage during a match is not, and breaks game and league rules. Circuit11 only lists review and prep tools.' },
      { question: 'Can it replace a coach?', answer: 'No. It finds patterns quickly, but a coach understands your goals, comms and context. Many players use both: AI to find the moments, a human to interpret them.' },
    ],
    listings: ['cs2-community-guide', 'league-of-legends-community-guide', 'valorant-community-guide', 'marvel-rivals-community-guide'],
  },
  {
    slug: 'run-a-league-with-less-admin',
    title: 'Run a Competitive League With Less Admin',
    description:
      'Rules questions, sign-ups, check-ins and rescheduling eat organizers alive. How to automate the repeat questions in a CS2, League, VALORANT or Marvel Rivals league.',
    h1: 'How to run a competitive league with less admin',
    published: '2026-11-13',
    updated: '2026-11-13',
    lede: 'Most league admin is the same dozen questions asked by a hundred people. Automate those, keep the rulings for yourself, and you get your evenings back.',
    sections: [
      {
        heading: 'List the questions you answer every week',
        body: ['Scan your last month of messages and tally the repeats. Rules, match times, how to sign up, what happens if a player is late, how to report a score and who to contact are usually the top of the list.'],
      },
      {
        heading: 'Write the rules so a machine can follow them',
        body: ['An assistant is only as clear as your rulebook. Write short, specific answers with the numbers in them.'],
        list: [
          'Match times and the grace period for late teams',
          'How forfeits, reschedules and substitutes work',
          'Roster and eligibility rules, including rank or region limits',
          'How scores are reported and how disputes are raised',
        ],
      },
      {
        heading: 'Keep rulings human',
        body: [
          'Automate answers, never judgment. Disputes, penalties and anything involving suspected cheating should go straight to an organizer. A good assistant says it is an AI, answers from your rules, and passes anything else on with the context attached.',
        ],
      },
      {
        heading: 'Review what it got wrong',
        body: ['Read the conversations for the first few weeks. Every wrong answer is a missing line in your rulebook, and fixing the rulebook helps your human players too.'],
      },
    ],
    faqs: [
      { question: 'Will players mind talking to an AI?', answer: 'Not if it answers quickly and correctly, says plainly that it is an AI, and makes it easy to reach a person for anything that matters.' },
      { question: 'How long does setup take?', answer: 'Often an evening: gather your rules, paste them in, test with real questions from past seasons, then put it on your site. Expect to tune it for a few weeks.' },
    ],
    listings: ['cs2-community-guide', 'league-of-legends-community-guide', 'valorant-community-guide', 'marvel-rivals-community-guide'],
  },
  {
    slug: 'how-to-choose-an-esports-ai-tool',
    title: 'How to Choose an Esports AI Tool: 8 Questions',
    description:
      'Eight questions to ask before using an AI tool for CS2, League, VALORANT or Marvel Rivals: what it does, rules compliance, your data, cost and how to leave.',
    h1: 'How to choose an esports AI tool: eight questions',
    published: '2026-11-13',
    updated: '2026-11-13',
    lede: 'There are a lot of tools promising an edge. These questions help you find the ones that are legitimate, accurate and worth your time.',
    sections: [
      {
        heading: 'The eight questions',
        body: ['Ask these of any tool, ours included, and expect a straight answer to each.'],
        list: [
          'What exactly does it do, and which game and version is it current for?',
          'Is it for prep and review, or does it act during a match? (If during, walk away.)',
          'Does it follow the game publisher\'s rules and my league\'s rules?',
          'What happens to my demos, VODs and data? Is it used to train other models?',
          'How accurate is it, and does the builder say where it fails?',
          'Can I try it free, and cancel any time?',
          'What does it cost once I use it every week?',
          'Who made it, and will they answer when something breaks?',
        ],
      },
      {
        heading: 'Stay on the right side of the rules',
        body: [
          'Game publishers and leagues set what is allowed. Anything that reads the game in real time, overlays hidden information or automates inputs risks your account. Stick to tools that work on footage and data after the fact, and check your league\'s rules if you are unsure.',
        ],
      },
      {
        heading: 'Test on your own games',
        body: ['Run the tool on five of your own recent games. Count how many of its notes you agree with after watching the moment. That number matters more than any demo.'],
      },
    ],
    faqs: [
      { question: 'Is a tool that overlays info during matches okay?', answer: 'Often not. Anything that gives live information or automates play can break the game\'s rules and get accounts banned. Circuit11 does not make tools that act during a match.' },
      { question: 'How fresh does a tool need to be?', answer: 'Games patch often and metas move. Look for a tool that states which game version it was last updated for.' },
    ],
    listings: ['cs2-community-guide', 'league-of-legends-community-guide', 'valorant-community-guide', 'marvel-rivals-community-guide'],
  },
];
