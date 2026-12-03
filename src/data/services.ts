// What Circuit11 sells: the care plans, the project work, how it works, and who it is for.
// Prices and plan contents live here and nowhere else. The plans page, the home page, the structured data
// (src/seo.ts) and the tests all read this file, so change a number here and every page follows.
// Keep deploy/stripe-catalog.json in step if you change a plan price.

export interface Plan {
  slug: string;
  name: string;
  /** US dollars per month. */
  monthly: number;
  /** One line under the name. */
  tagline: string;
  /** Who it suits. */
  fit: string;
  /** What is in the plan. Each line is something that is actually done, not a feature name. */
  includes: string[];
  /** The plan the visitor should look at first. */
  featured?: boolean;
}

export const PLANS: Plan[] = [
  {
    slug: 'basic',
    name: 'Care Basic',
    monthly: 99,
    tagline: 'Keep a simple site safe and online.',
    fit: 'A small site that rarely changes, such as a business card or a club page.',
    includes: [
      'Uptime monitoring, with an alert to me the moment the site goes down',
      'Backups of the site, kept off the web server',
      'Security and software updates, applied and checked',
      'Domain, SSL certificate and renewal dates watched so nothing lapses',
      'A short monthly report in plain English',
      'One small content change a month (text, hours, a photo)',
      'Replies by email within two business days',
    ],
  },
  {
    slug: 'standard',
    name: 'Care Standard',
    monthly: 199,
    tagline: 'Everything in Basic, plus changes and checkups.',
    fit: 'A site that changes now and then, or one customers use to reach you every day.',
    featured: true,
    includes: [
      'Everything in Care Basic',
      'Up to four content changes a month',
      'A monthly check of speed, mobile layout, broken links and forms',
      'A test pass on your contact form and key pages after every update',
      'Replies by email within one business day',
    ],
  },
  {
    slug: 'plus',
    name: 'Care Plus',
    monthly: 399,
    tagline: 'Standard, plus real development time every month.',
    fit: 'A business that wants the site to keep growing: new pages, forms, integrations or a small tool.',
    includes: [
      'Everything in Care Standard',
      'Up to four hours of development a month: new pages, forms, integrations or small tool features',
      'Unused hours do not roll over, so the work stays steady',
      'A call or video meeting each month if you want one',
      'Priority replies, the same business day',
    ],
  },
];

export const findPlan = (slug?: string) => PLANS.find((p) => p.slug === slug);

export const usd = (n: number): string => `$${n.toLocaleString('en-US')}`;

/** Things that apply to every plan. */
export const ALL_PLANS_INCLUDE: string[] = [
  'Month to month. Cancel any time, effective at the end of the month you have paid for',
  'You own your site, your content, your domain and your hosting account. Nothing is held hostage',
  'Hosting and domain fees are paid straight to the provider at their price, with no markup',
  'I work remotely by email, phone or video call, whichever you prefer',
];

export interface Offer {
  id: string;
  title: string;
  blurb: string;
  points: string[];
  price: string;
  cta: string;
  topic: string;
}

export const PROJECTS: Offer[] = [
  {
    id: 'build',
    title: 'A new website',
    blurb: 'A clear, fast site that works on a phone and tells customers what you do, where you are and how to reach you.',
    points: [
      'A short conversation first, so the site matches how your business really works',
      'Written for the customers you want, not for search engines alone',
      'Tested on phones and common browsers before it goes live',
      'Set up so it can move to a Care plan the day it launches',
    ],
    price: 'Quoted per project. A typical small-business site starts around $1,000',
    cta: 'Ask about a new website',
    topic: 'quote',
  },
  {
    id: 'tools',
    title: 'A small custom tool',
    blurb: 'Software shaped to one job in your business, when a spreadsheet is no longer enough and a big system is too much.',
    points: [
      'Examples: online booking or request forms, quote and estimate tools, inventory or equipment lists, member or roster management',
      'Sign-in and roles when different people should see different things',
      'Built in small steps, so you see it working early and can change direction',
      'Can run alongside a Care plan, so it stays maintained after launch',
    ],
    price: 'Quoted per project after we talk through what you need',
    cta: 'Ask about a custom tool',
    topic: 'tool',
  },
];

export const STEPS: [title: string, body: string][] = [
  ['Free site check', 'Send me your website address. I look at speed, how it looks on a phone, security basics and broken links, and send back a short list of what I found.'],
  ['We agree on a plan', 'If you want help, I recommend a plan or a project and tell you the price. No pressure, and nothing starts until you say so.'],
  ['I take care of it', 'I set up monitoring and backups, fix what needs fixing, and send you a plain monthly report so you can see what was done.'],
];

export const WHO_FOR: [title: string, body: string][] = [
  ['Farm and ag businesses', 'Equipment dealers, repair and service shops, suppliers and custom operators.'],
  ['Trades and repair', 'Contractors, mechanics, welders and other shops where the phone is the real sales tool.'],
  ['Clubs, nonprofits and member groups', 'Places with a calendar, a roster and a few volunteers who do not want to be the website person.'],
  ['Local retail and services', 'Shops, salons, studios and offices that need to be found and trusted online.'],
];

export const HOW_I_WORK: [title: string, body: string][] = [
  ['Tested before it goes live', 'I check forms, links, mobile layout and the important pages before a change reaches your visitors, and again after.'],
  ['Watched while it is live', 'Monitoring alerts me when something breaks, so I can start on the fix right away.'],
  ['Backed up and recoverable', 'Backups are kept off the web server, so a bad update or an attack does not take your only copy with it.'],
  ['Explained in plain English', 'Every month you get a short report of what was checked, what was changed and what to watch.'],
];

export const AREA = 'Wichita, Kansas';
export const AREA_SERVED = 'Wichita and the rest of Kansas';
export const OUTREACH_NOTE = 'Based in Wichita and working with businesses across Kansas.';
