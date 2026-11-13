import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Cobalt: instrument-panel blue, deep enough for white text at AA
        brand: {
          50: '#edf3fc',
          100: '#d9e6f9',
          200: '#b7cef2',
          300: '#8aaee6',
          400: '#5a8ad6',
          500: '#3a6bbf',
          600: '#2757a8',
          700: '#1f4687',
          800: '#1b396d',
          900: '#172f58',
          950: '#0f1f3b',
        },
        // Cool slate, DARK scheme: the scale runs dark (50) to light (950), so `bg-ink-50` is the page, `bg-ink-100`
        // a card, `text-ink-950` a heading and `text-ink-600` muted copy. Every text pairing on ink-50/100 is >= 4.5:1.
        ink: {
          50: '#0d1828',
          100: '#162235',
          200: '#243245',
          300: '#364559',
          400: '#4a5b70',
          500: '#7a8ca1',
          600: '#a9b6c6',
          700: '#b3bfcc',
          800: '#d5dce4',
          900: '#e8ecf1',
          950: '#f5f7f9',
        },
        // Wheat gold (Kansas field, runway stripe): small marks only
        signal: {
          300: '#e8c873',
          400: '#d9ad43',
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
