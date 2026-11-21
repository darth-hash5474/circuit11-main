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
// the websites you allow there). Leave empty to show no chat bubble. See deploy/README.md: the assistant's own
// definition (deploy/agents.json) still describes the old esports bots and must be rewritten before it goes back on the site.
export const DESKFLYAI_WIDGET_KEY = '';

export const NAV_LINKS: { to: string; label: string }[] = [
  { to: '/plans', label: 'Plans' },
  { to: '/about', label: 'About' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];
