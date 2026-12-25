/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        border: 'var(--border)',
        input: 'var(--border)',
        ring: 'var(--primary)',
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        primary: {
          DEFAULT: 'var(--primary)',
          foreground: 'var(--primary-foreground)',
          deep: 'var(--primary-deep)',
        },
        secondary: {
          DEFAULT: 'var(--surface-secondary)',
          foreground: 'var(--foreground)',
        },
        accent: {
          DEFAULT: 'var(--amber)',
          foreground: 'var(--amber-foreground)',
        },
        earth: 'var(--earth)',
        warm: 'var(--warm-bg)',
        surface: {
          DEFAULT: 'var(--surface)',
          elevated: 'var(--surface-elevated)',
          secondary: 'var(--surface-secondary)',
        },
        sidebar: {
          DEFAULT: 'var(--sidebar-bg)',
          selected: 'var(--nav-selected)',
        },
        muted: {
          DEFAULT: 'var(--surface-secondary)',
          foreground: 'var(--text-muted)',
        },
        text: {
          primary: 'var(--foreground)',
          secondary: 'var(--text-secondary)',
          muted: 'var(--text-muted)',
        },
        status: {
          completed: '#15803D',
          scheduled: '#2563EB',
          warning: '#B45309',
          critical: '#DC2626',
          review: '#7C3AED',
          inactive: '#64748B',
        },
      },
      fontFamily: {
        sans: ['"Public Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['"Barlow"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: {
        sm: '6px',
        md: '8px',
        lg: '10px',
      },
      boxShadow: {
        subtle: '0 1px 2px 0 rgba(36, 53, 34, 0.05)',
        card: '0 1px 3px 0 rgba(36, 53, 34, 0.06), 0 1px 2px -1px rgba(36, 53, 34, 0.04)',
        elevated: '0 4px 12px -2px rgba(36, 53, 34, 0.1), 0 2px 4px -2px rgba(36, 53, 34, 0.05)',
      },
    },
  },
  plugins: [],
};
