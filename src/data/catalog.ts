// The shop catalog: ready-made website templates and the add-ons that go with them. Each entry becomes a real,
// prerendered, indexable page. Names and part numbers are placeholders from docs/marketplace-spec.md.
// Prices are shown only where one is real. Template prices are an open decision, so those pages say they are
// confirmed on the free call; set `price` on a template to show it.
import type { Faq } from './seo/types';

/** The shop is closed until this is true: while it is false there are no cart buttons and /api/checkout refuses. Flip it
 *  once template prices (priceCents) are set and Stripe is configured on the server. */
export const SHOP_OPEN = false;

export interface Genre {
  slug: string;
  name: string;
  blurb: string;
}

export interface Template {
  slug: string;
  part: string; // silkscreen-style part number, "TPL-01"
  name: string;
  genre: string; // Genre slug
  kind: string; // "Auto & diesel shops"
  title: string;
  description: string;
  h1: string;
  lede: string;
  pages: string[];
  features: string[];
  addons: string[]; // Addon slugs
  price?: string; // shown on the page
  priceCents?: number; // one-time, in US cents. A template without one cannot be put in the cart.
  faqs: Faq[];
}

export interface Addon {
  slug: string;
  part: string;
  name: string;
  title: string;
  description: string;
  h1: string;
  lede: string;
  what: string[]; // what it does
  fits: string[]; // Genre slugs
  price?: string; // shown on the page
  monthlyCents?: number; // US cents per month. An add-on with neither price cannot be put in the cart.
  onceCents?: number;
  billing: string; // "Monthly" | "One-time"
}

export const GENRES: Genre[] = [
  { slug: 'trades', name: 'Trades', blurb: 'For crews that live on calls and quote requests: auto shops, plumbers, roofers, landscapers.' },
  { slug: 'personal-services', name: 'Personal services', blurb: 'For appointment-based businesses with regulars: salons, barbers, nail and lash studios, groomers.' },
  { slug: 'shops-and-food', name: 'Shops & food', blurb: 'For places people walk into: retail shops, cafes, bakeries, restaurants and food trucks.' },
];

const SHARED_PAGES = ['Home', 'Services or menu', 'About', 'Contact'];

const faqs = (kind: string): Faq[] => [
  {
    question: 'Can you change the template to match my business?',
    answer: `Yes. We set it up with your name, logo, colors, photos, hours and prices, and write the wording for ${kind}. It starts from a layout that already works, so it is quicker than building from scratch.`,
  },
  {
    question: 'Do I own the site?',
    answer: 'Yes. There is no license fee and no lock-in. When it launches, the site and the domain are yours.',
  },
];

export const TEMPLATES: Template[] = [
  {
    slug: 'torque', part: 'TPL-01', name: 'Torque', genre: 'trades', kind: 'auto and diesel shops',
    title: 'Torque: Website Template for Auto & Diesel Shops',
    description: 'Torque is a ready-made website for auto and diesel shops: services, hours, a quote request form and tap-to-call. Set up with your name and photos, and yours to keep.',
    h1: 'Torque: a website for auto and diesel shops',
    lede: 'A fast, plain site that gets a driver from "my truck is making a noise" to calling your shop. Hours, services and a quote form are one tap away.',
    pages: [...SHARED_PAGES, 'Quote request'],
    features: ['Tap-to-call button on every page', 'Service list with room for common repairs and brands', 'Quote request form that emails you', 'Hours, map and parking notes', 'Reviews section'],
    addons: ['ai-assistant', 'review-requests', 'care-plan'], faqs: faqs('an auto or diesel shop'),
  },
  {
    slug: 'pipeline', part: 'TPL-02', name: 'Pipeline', genre: 'trades', kind: 'plumbing, HVAC and electrical',
    title: 'Pipeline: Website Template for Plumbing, HVAC & Electrical',
    description: 'Pipeline is a ready-made website for plumbers, HVAC and electrical crews: emergency call button, service areas and a quote form. Set up for your business and yours to keep.',
    h1: 'Pipeline: a website for plumbing, HVAC and electrical crews',
    lede: 'Built for the customer with water on the floor. A call button that is always in reach, the services you cover, and a short form for everything that is not an emergency.',
    pages: [...SHARED_PAGES, 'Service areas'],
    features: ['Emergency call button that stays on screen', 'Service and service-area pages', 'Quote request form', 'License and insurance details up front', 'Photos of finished work'],
    addons: ['ai-assistant', 'review-requests', 'care-plan'], faqs: faqs('a plumbing, HVAC or electrical business'),
  },
  {
    slug: 'crew', part: 'TPL-03', name: 'Crew', genre: 'trades', kind: 'roofing, landscaping and contractors',
    title: 'Crew: Website Template for Roofers, Landscapers & Contractors',
    description: 'Crew is a ready-made website for roofers, landscapers and contractors: project gallery, services and a free-estimate form. Set up with your photos, and yours to keep.',
    h1: 'Crew: a website for roofers, landscapers and contractors',
    lede: 'Your work is visual, so the site leads with it. A project gallery, the jobs you take, and an easy way to ask for a free estimate.',
    pages: [...SHARED_PAGES, 'Project gallery'],
    features: ['Before-and-after project gallery', 'Free-estimate form', 'Services and service area', 'Reviews and past-job notes', 'Seasonal banner for offers'],
    addons: ['ai-assistant', 'review-requests', 'care-plan'], faqs: faqs('a contractor or outdoor crew'),
  },
  {
    slug: 'chair', part: 'TPL-04', name: 'Chair', genre: 'personal-services', kind: 'salons and barbers',
    title: 'Chair: Website Template for Salons & Barbershops',
    description: 'Chair is a ready-made website for salons and barbershops: services and prices, your stylists, a gallery and a booking link. Set up with your branding, and yours to keep.',
    h1: 'Chair: a website for salons and barbershops',
    lede: 'Your menu of services and prices, the people behind the chairs, and a book-now button, all in a look that fits your shop.',
    pages: [...SHARED_PAGES, 'Stylists', 'Gallery'],
    features: ['Service menu with prices', 'Stylist profiles with their own booking links', 'Photo gallery', 'Book-now button on every page', 'Hours and walk-in notes'],
    addons: ['online-booking', 'review-requests', 'care-plan'], faqs: faqs('a salon or barbershop'),
  },
  {
    slug: 'studio-hours', part: 'TPL-05', name: 'Studio Hours', genre: 'personal-services', kind: 'nail, lash and spa studios',
    title: 'Studio Hours: Website Template for Nail, Lash & Spa Studios',
    description: 'Studio Hours is a ready-made website for nail, lash and spa studios: services, pricing, a gallery and booking. Set up with your look, and yours to keep.',
    h1: 'Studio Hours: a website for nail, lash and spa studios',
    lede: 'A calm, photo-forward site where regulars rebook in a few taps and new clients can see exactly what each service costs.',
    pages: [...SHARED_PAGES, 'Gallery', 'Policies'],
    features: ['Services with time and price', 'Photo gallery', 'Booking link and cancellation policy', 'Gift card and promo section', 'Hours and location'],
    addons: ['online-booking', 'review-requests', 'care-plan'], faqs: faqs('a nail, lash or spa studio'),
  },
  {
    slug: 'wag', part: 'TPL-06', name: 'Wag', genre: 'personal-services', kind: 'pet groomers',
    title: 'Wag: Website Template for Pet Groomers',
    description: 'Wag is a ready-made website for pet groomers: breeds and prices, vaccine requirements, before-and-after photos and booking. Set up for your shop, and yours to keep.',
    h1: 'Wag: a website for pet groomers',
    lede: 'Answers the questions every new customer asks first: what you charge by size, what shots are needed, and how to book a spot.',
    pages: [...SHARED_PAGES, 'Pricing by size', 'Gallery'],
    features: ['Pricing by breed or size', 'Vaccine and policy notes', 'Before-and-after gallery', 'Booking link', 'Hours and drop-off notes'],
    addons: ['online-booking', 'ai-assistant', 'care-plan'], faqs: faqs('a pet grooming business'),
  },
  {
    slug: 'corner-shop', part: 'TPL-07', name: 'Corner Shop', genre: 'shops-and-food', kind: 'retail shops',
    title: 'Corner Shop: Website Template for Local Retail Shops',
    description: 'Corner Shop is a ready-made website for retail shops: featured products, hours, location and events. Set up with your inventory highlights, and yours to keep.',
    h1: 'Corner Shop: a website for local retail shops',
    lede: 'Shows what you sell, when you are open and how to find you, so people check the site and then walk in.',
    pages: [...SHARED_PAGES, 'Featured products', 'Events'],
    features: ['Featured products and new arrivals', 'Hours and holiday hours', 'Map and parking notes', 'Events and sales banner', 'Email sign-up'],
    addons: ['ai-assistant', 'review-requests', 'care-plan'], faqs: faqs('a retail shop'),
  },
  {
    slug: 'daily-grind', part: 'TPL-08', name: 'Daily Grind', genre: 'shops-and-food', kind: 'cafes and bakeries',
    title: 'Daily Grind: Website Template for Cafes & Bakeries',
    description: 'Daily Grind is a ready-made website for cafes and bakeries: menu, hours, specials and catering requests. Set up with your menu and photos, and yours to keep.',
    h1: 'Daily Grind: a website for cafes and bakeries',
    lede: 'Your menu, today\'s specials and your hours, with a simple way to ask about catering and pre-orders.',
    pages: [...SHARED_PAGES, 'Menu', 'Catering'],
    features: ['Menu with prices and dietary tags', 'Daily specials banner', 'Catering and pre-order request form', 'Hours and holiday hours', 'Photo gallery'],
    addons: ['menu-editor', 'review-requests', 'care-plan'], faqs: faqs('a cafe or bakery'),
  },
  {
    slug: 'menu-board', part: 'TPL-09', name: 'Menu Board', genre: 'shops-and-food', kind: 'restaurants and food trucks',
    title: 'Menu Board: Website Template for Restaurants & Food Trucks',
    description: 'Menu Board is a ready-made website for restaurants and food trucks: menu, hours, locations and a reservation or order link. Set up for you, and yours to keep.',
    h1: 'Menu Board: a website for restaurants and food trucks',
    lede: 'A menu that loads fast on a phone, hours and locations that are always right, and a clear way to order or book a table.',
    pages: [...SHARED_PAGES, 'Menu', 'Locations'],
    features: ['Phone-friendly menu', 'Locations and today\'s truck stop', 'Reservation or order link', 'Hours and holiday hours', 'Photo gallery'],
    addons: ['menu-editor', 'ai-assistant', 'care-plan'], faqs: faqs('a restaurant or food truck'),
  },
];

export const ADDONS: Addon[] = [
  {
    slug: 'ai-assistant', part: 'PLG-01', name: 'Circuit11 AI assistant',
    title: 'Circuit11 AI Add-on: An Assistant for Your Website',
    description: 'Add the Circuit11 AI assistant to your site. It answers customer questions from your own info, says it is an AI, and hands tricky ones to you.',
    h1: 'Circuit11 AI: an assistant for your website',
    lede: 'Answers the questions you get all day, like hours, prices and service areas, from information you give it. Anything it cannot answer goes to you.',
    what: ['Answers customer questions from your own info', 'Always says it is an AI', 'Hands tricky questions to you by email', 'Works on any website, not only ours'],
    fits: ['trades', 'personal-services', 'shops-and-food'], billing: 'Monthly',
  },
  {
    slug: 'online-booking', part: 'PLG-02', name: 'Online booking',
    title: 'Online Booking Add-on for Appointment Businesses',
    description: 'Add online booking to your site so clients pick a service, a time and a person without calling. Reminders included. Built for salons, studios and groomers.',
    h1: 'Online booking for appointment businesses',
    lede: 'Clients pick a service, a time and a person, and the booking lands on your calendar. Fewer phone calls, fewer no-shows.',
    what: ['Pick a service, time and staff member', 'Email reminders to cut no-shows', 'Block off days and set your hours', 'Works on a phone'],
    fits: ['personal-services'], billing: 'Monthly',
  },
  {
    slug: 'review-requests', part: 'PLG-03', name: 'Review requests',
    title: 'Review Requests Add-on: Get More Google Reviews',
    description: 'Add review requests to your site: send happy customers a short link to leave a Google review after the job. No ranking promises, just an easier ask.',
    h1: 'Review requests that make leaving a review easy',
    lede: 'After a job or a visit, send the customer one short link to your Google reviews. More happy customers actually follow through.',
    what: ['One short link to your Google reviews', 'Email or text template you can send in a few seconds', 'A reviews section that stays up to date on your site'],
    fits: ['trades', 'personal-services', 'shops-and-food'], billing: 'Monthly',
  },
  {
    slug: 'menu-editor', part: 'PLG-04', name: 'Menu editor',
    title: 'Menu Editor Add-on: Update Your Menu Yourself',
    description: 'Add a menu editor to your site so you can change items, prices and specials yourself in a minute, without calling a developer. For cafes, bakeries and restaurants.',
    h1: 'A menu you can update yourself',
    lede: 'Change a price, mark an item sold out or post today\'s special from your phone. The site updates right away.',
    what: ['Edit items, prices and dietary tags', 'Mark items sold out', 'Post daily specials', 'Works from a phone'],
    fits: ['shops-and-food'], billing: 'Monthly',
  },
  {
    slug: 'care-plan', part: 'PLG-05', name: 'Care plan',
    title: 'Care Plan: Hosting, Updates & Small Changes for Your Site',
    description: 'A monthly care plan for your website: hosting checks, updates and small changes, so the site stays current without you thinking about it.',
    h1: 'A care plan that keeps your site current',
    lede: 'Hosting checks, updates and small changes each month, so the site stays current without you thinking about it.',
    what: ['Hosting and uptime checks', 'Updates and small changes', 'Text, hours, prices and photo swaps', 'Bigger changes are quoted separately'],
    fits: ['trades', 'personal-services', 'shops-and-food'], price: '$100 per month', monthlyCents: 10000, billing: 'Monthly',
  },
];

export const templatePath = (slug: string) => `/templates/${slug}`;
export const addonPath = (slug: string) => `/addons/${slug}`;
export const findTemplate = (slug?: string) => TEMPLATES.find((t) => t.slug === slug);
export const findAddon = (slug?: string) => ADDONS.find((a) => a.slug === slug);
export const findGenre = (slug?: string) => GENRES.find((g) => g.slug === slug);
