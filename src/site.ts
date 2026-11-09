// Business details shared by the header, footer, contact page, and JSON-LD.
// Change them here and every page picks it up.

export const SITE_URL = 'https://prairiewebstudio.com';
export const SITE_NAME = 'Prairie Web Studio';

export const EMAIL = 'ggriffith@prairiewebstudio.com';

export const HERO_IMAGE = '/assets/wordpress-import/kansas-fields.avif';
export const HERO_IMAGE_ALT = 'Sunset over Kansas prairie fields';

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
