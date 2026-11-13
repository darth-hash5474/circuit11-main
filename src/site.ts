// Business details shared by the header, footer, contact page, and JSON-LD.
// Change them here and every page picks it up.

export const SITE_URL = 'https://circuit11.com';
export const SITE_NAME = 'Circuit11';

export const EMAIL = 'ggriffith@circuit11.com';

// Social share image (Open Graph / Twitter) and the logo-style image in JSON-LD.
export const SHARE_IMAGE = '/assets/og-devforge.png';
export const SHARE_IMAGE_ALT = 'Circuit11: AI tools for competitive players and leagues in CS2, League of Legends, VALORANT and Marvel Rivals.';

// Circuit11 AI is our own AI assistant software. The site links to it directly.
export const DESKFLYAI_URL = 'https://ai.circuit11.com';
export const DESKFLYAI_DEMOS_URL = 'https://ai.circuit11.com/demos';

// Public site key of the Circuit11 assistant (a "pk_..." value from Circuit11 AI, safe to commit: it only works on
// the websites you allow there). Leave empty to show no chat bubble. See deploy/README.md.
// Forge chat is paused. To turn it back on, set this to 'pk_5ki0g4Yz2JNAEyT-a_1Fe5EC'.
export const DESKFLYAI_WIDGET_KEY = '';

export const NAV_LINKS: { to: string; label: string }[] = [
  { to: '/bots', label: 'Bots' },
  { to: '/games', label: 'Games' },
  { to: '/guides', label: 'Guides' },
  { to: '/ai-assistant', label: 'Circuit11 AI' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Support' },
];
