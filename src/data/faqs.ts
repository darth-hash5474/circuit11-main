// Rendered on the FAQ page and emitted as FAQPage JSON-LD from the same list,
// so the visible answers and the structured data can't drift apart.
export type Faq = { question: string; answer: string };

export const FAQS: Faq[] = [
  {
    question: 'What is Circuit11?',
    answer:
      'Circuit11 builds and sells AI bots and tools for competitive and casual gaming communities, by subscription. Every bot is made and run by Circuit11 and tuned to one game.',
  },
  {
    question: 'Which games do you cover?',
    answer:
      'Counter-Strike 2, League of Legends, VALORANT and Marvel Rivals. Each game has its own page, and each bot is tuned to one game.',
  },
  {
    question: 'What is the difference between competitive and casual bots?',
    answer:
      'Competitive bots are tuned for leagues, tournaments and teams: strict rules, scheduling, check-ins, forfeits and results. Casual bots are tuned for friendly clubs and open communities: new-player help, finding a group and community etiquette. Both start from a template and answer from the rules and info you give them.',
  },
  {
    question: 'Are the game bots available now?',
    answer:
      'Not yet. They are listed as coming soon, and you can request early access. Today you can build your own on Circuit11 AI, which is free to start and is what the game bots are built on.',
  },
  {
    question: 'Are these tools allowed in matches?',
    answer:
      'Circuit11 builds prep, review and league-operations tools only. Anything that gives live information or an advantage during a match, or that breaks a game publisher\'s or a league\'s rules, is something Circuit11 does not make.',
  },
  {
    question: 'Who are the bots for?',
    answer:
      'Competitive and casual players, teams, league and tournament organizers, and community owners in CS2, League of Legends, VALORANT and Marvel Rivals.',
  },
  {
    question: 'Do I need technical skills to use what I find here?',
    answer:
      "No. Each bot's page says plainly what it does and what setup it needs. Most take a form or a pasted line of code, not programming. If something does need technical skills, the page says so.",
  },
  {
    question: 'Where is Circuit11 based?',
    answer:
      "Circuit11 is fully remote and self-serve, serving customers anywhere in the US. There are no calls or meetings. Everything happens online and by email.",
  },
  {
    question: 'Is checkout open?',
    answer:
      "Not yet for hosted purchases on Circuit11 itself. Today, bot pages link to where you can try it, and Circuit11 AI is free to start. When on-site checkout opens, it runs through Stripe and Circuit11 never sees your card.",
  },
  {
    question: 'What is Circuit11 AI?',
    answer:
      "Circuit11 AI is our own AI chat assistant and the engine under the game bots. You teach it your rules, schedule and policies, and it answers players' everyday questions day or night. It always says it is an AI, and anything tricky goes to you.",
  },
  {
    question: 'Is Circuit11 AI finished?',
    answer:
      "Not yet, and we'd rather say so plainly. It works today and real communities can use it, but it is in early access and we are improving it every week. The Circuit11 AI page lists exactly what it can and cannot do.",
  },
  {
    question: 'Do I need a particular website to use Circuit11 AI?',
    answer:
      "No. Circuit11 AI works on most websites, including Wix, Squarespace, WordPress and Shopify, by pasting one line of code, and it can run on its own hosted chat page if you don't have a site at all.",
  },
];
