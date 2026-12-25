/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        heading: ['Sora', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        sidebar: {
          DEFAULT: 'var(--sidebar-bg)',
          foreground: 'var(--sidebar-fg)',
          muted: 'var(--sidebar-muted)',
          border: 'var(--sidebar-border)',
          active: 'var(--sidebar-active)',
          'active-fg': 'var(--sidebar-active-fg)',
        },
        solar: {
          evergreen: '#1B5948',
          forest: '#102E27',
          amber: '#E9A82D',
          'amber-light': '#F7C65C',
          sage: '#709487',
          warm: '#FFF7E3',
          selected: '#DDEDE4',
          mint: '#76D6A7',
        },
        status: {
          completed: '#15803D',
          pending: '#B45309',
          progress: '#2563EB',
          critical: '#DC2626',
          review: '#7C3AED',
          inactive: '#64748B',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      boxShadow: {
        subtle: '0 1px 2px 0 rgba(16, 46, 39, 0.04)',
        card: '0 1px 3px 0 rgba(16, 46, 39, 0.06), 0 1px 2px -1px rgba(16, 46, 39, 0.04)',
        elevated: '0 8px 24px -4px rgba(16, 46, 39, 0.12), 0 2px 6px -2px rgba(16, 46, 39, 0.06)',
      },
    },
  },
  plugins: [],
};
