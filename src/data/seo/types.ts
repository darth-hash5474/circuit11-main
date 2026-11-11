// The shapes behind every generated page. Each entry becomes a real page with its own URL, title, description,
// structured data and an entry in the sitemap. Add an entry to a list and it is built, linked and indexed.

export interface Faq {
  question: string;
  answer: string;
}

export interface Service {
  slug: string;
  name: string; // short label, used in links
  title: string; // <title>, under ~60 characters
  description: string; // meta description, 120-160 characters
  h1: string;
  lede: string;
  sections: { heading: string; body: string[] }[];
  includes: string[];
  faqs: Faq[];
  related: { industries: string[]; guides: string[] };
}

export interface Industry {
  slug: string;
  name: string; // "Farms & ranches"
  singular: string; // "farm or ranch"
  title: string;
  description: string;
  h1: string;
  lede: string;
  needs: { heading: string; body: string }[];
  onSite: string[]; // what the website should actually contain
  mistakes: string[]; // what goes wrong on this kind of site
  faqs: Faq[];
  services: string[];
  guides: string[];
}

export interface Area {
  slug: string;
  name: string;
  county: string;
  lat: number;
  lon: number;
  title: string;
  description: string;
  h1: string;
  lede: string;
  local: string[]; // true, specific context about the place
  searchers: string; // what people there search for, and how remote work fits
  industries: string[]; // the industries that fit this place best
  faqs: Faq[];
  mapLabel?: string; // shown on the Kansas chart; cities near Wichita are grouped under it
  group?: string; // slug of the area this one is shown under on the chart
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
  services: string[];
}
