// Business details shared by the header, footer, contact page, and JSON-LD.
// Change them here and every page picks it up.

export const SITE_URL = 'https://circuit11.com';
export const SITE_NAME = 'Circuit11';

export const EMAIL = 'contact@circuit11.com';

// Social share image (Open Graph / Twitter) and the logo-style image in JSON-LD.
export const SHARE_IMAGE = '/assets/og-circuit11.png';
export const SHARE_IMAGE_ALT = 'Circuit11: website care and custom software for Kansas businesses, based in Wichita.';

// Circuit11 AI is our own AI assistant software. It is not part of the website offer, but the chat bubble can still be
// switched on from here. The site links to it directly.
export const DESKFLYAI_URL = 'https://ai.circuit11.com';
export const DESKFLYAI_DEMOS_URL = 'https://ai.circuit11.com/demos';

// Public site key of the Circuit11 assistant (a "pk_..." value from Circuit11 AI, safe to commit: it only works on
// the websites listed under that assistant's "allowed websites" in Circuit11 AI, so https://circuit11.com must be
// on that list). Leave empty to show no chat bubble. The bubble answers from whatever that assistant was set up to
// know, so make sure it describes Circuit11's website care and custom software, not another business.
export const DESKFLYAI_WIDGET_KEY = 'pk_4MOBjhmR9Yu-zgryK-xVjVtd';

export const NAV_LINKS: { to: string; label: string }[] = [
  { to: '/plans', label: 'Plans' },
  { to: '/about', label: 'About' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];
