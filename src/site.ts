// Business details shared by the header, footer, contact page, and JSON-LD.
// Change them here and every page picks it up.

export const SITE_URL = 'https://devforgeict.com';
export const SITE_NAME = 'DevForge ICT';

export const EMAIL = 'ggriffith@devforgeict.com';

// Social share image (Open Graph / Twitter) and the logo-style image in JSON-LD.
export const SHARE_IMAGE = '/assets/og-devforge.png';
export const SHARE_IMAGE_ALT = 'DevForge ICT: websites, web apps & software for local businesses. Wichita, KS.';

// CortexMods is our own AI assistant software. The site links to it directly.
export const CORTEXMODS_URL = 'https://cortexmods.com';
export const CORTEXMODS_DEMOS_URL = 'https://cortexmods.com/demos';

// The only town where an in-person meeting is ever on the table.
// Everywhere else, meetings happen over Zoom.
export const HOME_TOWN = 'Wichita';

export const NAV_LINKS: { to: string; label: string }[] = [
  { to: '/services', label: 'Services' },
  { to: '/ai-assistant', label: 'AI Assistant' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];
