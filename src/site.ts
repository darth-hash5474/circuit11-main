// Business details shared by the header, footer, contact page, and JSON-LD.
// Change them here and every page picks it up.

export const SITE_URL = 'https://devforgeict.com';
export const SITE_NAME = 'DevForge ICT';

export const EMAIL = 'ggriffith@devforgeict.com';

// Social share image (Open Graph / Twitter) and the logo-style image in JSON-LD.
export const SHARE_IMAGE = '/assets/og-devforge.png';
export const SHARE_IMAGE_ALT = 'DevForge ICT: websites, web apps & software for small businesses. Based in Wichita, KS.';

// DeskFlyAI is our own AI assistant software. The site links to it directly.
export const DESKFLYAI_URL = 'https://deskflyai.com';
export const DESKFLYAI_DEMOS_URL = 'https://deskflyai.com/demos';

// Public site key of the DevForge assistant (a "pk_..." value from DeskFlyAI, safe to commit: it only works on
// the websites you allow there). Leave empty to show no chat bubble. See deploy/README.md.
// Forge chat is paused. To turn it back on, set this to 'pk_5ki0g4Yz2JNAEyT-a_1Fe5EC'.
export const DESKFLYAI_WIDGET_KEY = '';

// The only town where an in-person meeting is ever on the table.
// Everywhere else, meetings happen over Zoom.
export const HOME_TOWN = 'Wichita';

export const NAV_LINKS: { to: string; label: string }[] = [
  { to: '/services', label: 'Services' },
  { to: '/industries', label: 'Industries' },
  { to: '/areas', label: 'Kansas' },
  { to: '/guides', label: 'Guides' },
  { to: '/ai-assistant', label: 'AI Assistant' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];
