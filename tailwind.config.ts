import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Cyan "scope" accent: links, focus rings, HUD lines and tinted panels. Solid buttons use `signal`.
        brand: {
          50: '#e6fcff',
          100: '#c2f7fc',
          200: '#8ff0f9',
          300: '#5ee7f5',
          400: '#2bd3e6',
          500: '#12a9bd',
          600: '#0e869a',
          700: '#0c6a7b',
          800: '#0b505d',
          900: '#083842',
          950: '#04232a',
        },
        // Graphite neutrals, DARK scheme: the scale runs dark (50) to light (950), so `bg-ink-50` is the page,
        // `bg-ink-100` a panel, `text-ink-950` a heading and `text-ink-600` muted copy. Text on ink-50/100 is >= 4.5:1.
        ink: {
          50: '#07090d',
          100: '#0f131a',
          200: '#1a212c',
          300: '#2a3441',
          400: '#3d4a5c',
          500: '#8593a6',
          600: '#a8b4c4',
          700: '#bfc9d6',
          800: '#d5dde7',
          900: '#eaeff5',
          950: '#f7f9fc',
        },
        // Hot red-orange (the one action colour): buttons and small marks. Dark text on it (about 7:1).
        signal: {
          300: '#ff8a73',
          400: '#ff5a47',
          500: '#e03a28',
        },
      },
      fontFamily: {
        // Rajdhani: squared, condensed, scoreboard feel. Headlines, navigation, labels and buttons.
        sans: ['"Rajdhani"', '"Arial Narrow"', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'Arial', 'sans-serif'],
        // Body copy: Inter, easy to read at small sizes on a phone
        body: ['"Inter Variable"', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'Arial', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', '"Liberation Mono"', 'monospace'],
      },
      borderRadius: {
        // Machined edges, not pillows
        DEFAULT: '1px',
        md: '3px',
        lg: '4px',
        xl: '5px',
        '2xl': '6px',
      },
      boxShadow: {
        glow: 'none',
        card: '0 1px 0 rgba(0, 0, 0, 0.35)',
        'card-hover': '0 0 0 1px rgba(94, 231, 245, 0.35), 0 8px 24px -10px rgba(94, 231, 245, 0.25)',
      },
    },
  },
  plugins: [],
} satisfies Config;
