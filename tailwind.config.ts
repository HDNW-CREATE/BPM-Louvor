import type { Config } from 'tailwindcss';
import animate from 'tailwindcss-animate';

const channel = (name: string) => `rgb(var(--${name}-rgb) / <alpha-value>)`;

export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    container: { center: true, padding: '1rem' },
    extend: {
      colors: {
        bg: { DEFAULT: channel('bg'), elevated: channel('bg-elevated') },
        surface: { DEFAULT: channel('surface'), 2: channel('surface-2') },
        line: channel('border'),
        accent: {
          DEFAULT: channel('accent'),
          bright: channel('accent-bright'),
          deep: channel('accent-deep'),
          foreground: channel('bg'),
        },
        ink: {
          DEFAULT: channel('text'),
          muted: channel('text-muted'),
          subtle: channel('text-subtle'),
        },
        sand: channel('sand'),
        success: channel('success'),
        danger: channel('danger'),
        // Aliases usados pelos componentes no estilo shadcn/ui
        background: channel('bg'),
        foreground: channel('text'),
        border: channel('border'),
        input: channel('border'),
        ring: channel('accent'),
        primary: { DEFAULT: channel('accent'), foreground: channel('bg') },
        muted: { DEFAULT: channel('surface-2'), foreground: channel('text-muted') },
        destructive: { DEFAULT: channel('danger'), foreground: channel('bg') },
        popover: { DEFAULT: channel('surface'), foreground: channel('text') },
        card: { DEFAULT: channel('surface'), foreground: channel('text') },
      },
      fontFamily: {
        serif: ['"Playfair Display"', '"DM Serif Display"', 'Georgia', 'serif'],
        sans: ['Manrope', 'Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      borderRadius: {
        card: '1.375rem',
        xl2: '1.25rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        glow: '0 0 40px rgba(200, 137, 77, 0.35)',
        'glow-sm': '0 0 20px rgba(200, 137, 77, 0.3)',
        'glow-lg': '0 0 70px rgba(200, 137, 77, 0.45)',
        card: '0 12px 30px -12px rgba(0, 0, 0, 0.6)',
      },
      backgroundImage: {
        'card-feature': 'linear-gradient(135deg, #3A2A1F 0%, #1A120D 100%)',
        'accent-gradient': 'linear-gradient(135deg, #E3AE72 0%, #C8894D 45%, #8B5A2B 100%)',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'glow-pulse': {
          '0%, 100%': { opacity: '0.45', transform: 'scale(0.96)' },
          '50%': { opacity: '0.9', transform: 'scale(1.04)' },
        },
        spin: { to: { transform: 'rotate(360deg)' } },
      },
      animation: {
        shimmer: 'shimmer 1.8s ease-in-out infinite',
        'glow-pulse': 'glow-pulse 2.4s ease-in-out infinite',
        'spin-slow': 'spin 6s linear infinite',
      },
    },
  },
  plugins: [animate],
} satisfies Config;
