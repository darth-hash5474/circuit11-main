// The shapes behind every generated page. Each entry becomes a real page with its own URL, title, description,
// structured data and an entry in the sitemap. Add an entry to a list and it is built, linked and indexed.

export interface Faq {
  question: string;
  answer: string;
}

export interface Guide {
  slug: string;
  title: string;
  description: string;
  h1: string;
  published: string; // ISO date
  updated: string;
  lede: string;
  sections: { heading: string; body: string[]; list?: string[] }[];
  faqs: Faq[];
  listings: string[]; // bot slugs worth linking from this guide
}
