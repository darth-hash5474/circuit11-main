import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Air Capital sky blue: Wichita's aviation heritage, crisp and technical
        brand: {
          50: '#eef6ff',
          100: '#d9eaff',
          200: '#bcdaff',
          300: '#8ec3ff',
          400: '#59a2fb',
          500: '#3482f6',
          600: '#1f66e0',
          700: '#1a52b8',
          800: '#1b4694',
          900: '#1c3c75',
          950: '#13264a',
        },
        // Cool navy slate: the night-sky / blueprint neutral
        ink: {
          50: '#f6f8fb',
          100: '#e9edf3',
          200: '#d3dbe6',
          300: '#b0bdcd',
          400: '#8496ad',
          500: '#64778f',
          600: '#4d5e75',
          700: '#3d4b5f',
          800: '#2a3546',
          900: '#18212f',
          950: '#0b1220',
        },
        // Runway-light amber, used sparingly for small highlights
        signal: {
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'Oxygen',
          'Ubuntu',
          'Cantarell',
          '"Helvetica Neue"',
          'Arial',
          'sans-serif',
        ],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', '"Liberation Mono"', 'monospace'],
      },
      boxShadow: {
        glow: '0 12px 32px -14px rgba(31, 102, 224, 0.55)',
        card: '0 4px 22px -6px rgba(11, 18, 32, 0.10)',
        'card-hover': '0 14px 34px -12px rgba(11, 18, 32, 0.18)',
      },
      backgroundImage: {
        // Blueprint grid lines for dark (navy) sections
        blueprint:
          'linear-gradient(rgba(142, 195, 255, 0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(142, 195, 255, 0.07) 1px, transparent 1px)',
        // Faint grid for light sections
        'grid-pattern':
          'linear-gradient(rgba(24, 33, 47, 0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(24, 33, 47, 0.045) 1px, transparent 1px)',
      },
      backgroundSize: {
        grid: '48px 48px',
      },
    },
  },
  plugins: [],
} satisfies Config;
