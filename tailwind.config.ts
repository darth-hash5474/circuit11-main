import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Circuit green (DevForge ICT "Circuit" look): accent text, links, focus rings and tinted panels. Solid buttons use `signal`.
        brand: {
          50: '#e8f8ee',
          100: '#c9f0d9',
          200: '#a2e6bd',
          300: '#7ee0a6',
          400: '#4fcb85',
          500: '#23904f',
          600: '#1b7a45',
          700: '#176b3d',
          800: '#124f2e',
          900: '#0d3a22',
          950: '#082616',
        },
        // Solder-mask green neutrals, DARK scheme: the scale runs dark (50) to light (950), so `bg-ink-50` is the page,
        // `bg-ink-100` a card, `text-ink-950` a heading and `text-ink-600` muted copy. Every text pairing on ink-50/100 is >= 4.5:1.
        ink: {
          50: '#06140e',
          100: '#0d2f20',
          200: '#1d4a33',
          300: '#2a6044',
          400: '#3f7a5a',
          500: '#7fa690',
          600: '#a9c9b6',
          700: '#bdd8c7',
          800: '#d3e8dc',
          900: '#eaf6ee',
          950: '#f5fbf7',
        },
        // Copper gold (the one action colour): buttons and small marks. Dark text on it.
        signal: {
          300: '#f2c565',
          400: '#e6b34a',
          500: '#bf922b',
        },
      },
      fontFamily: {
        // B612 was designed by Airbus for cockpit displays. Headlines, navigation and controls.
        sans: ['"B612"', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif'],
        // Body copy: a sturdy text serif, easy to read on a phone
        body: ['"Source Serif 4 Variable"', 'Georgia', '"Times New Roman"', 'serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', '"Liberation Mono"', 'monospace'],
      },
      borderRadius: {
        // Machined edges, not pillows
        DEFAULT: '2px',
        md: '3px',
        lg: '4px',
        xl: '5px',
        '2xl': '6px',
      },
      boxShadow: {
        glow: 'none',
        card: '0 1px 0 rgba(0, 0, 0, 0.35)',
        'card-hover': '0 6px 18px -8px rgba(13, 24, 40, 0.22)',
      },
      backgroundImage: {
        // Faint chart grid, for the one diagram that earns it
        grid: 'linear-gradient(rgba(23, 47, 88, 0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(23, 47, 88, 0.06) 1px, transparent 1px)',
      },
      backgroundSize: {
        grid: '32px 32px',
      },
    },
  },
  plugins: [],
} satisfies Config;
