/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        heading: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['IBM Plex Mono', 'ui-monospace', 'monospace'],
      },
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        surface: {
          DEFAULT: 'hsl(var(--surface))',
          secondary: 'hsl(var(--surface-secondary))',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          hover: 'hsl(var(--primary-hover))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        sidebar: {
          DEFAULT: 'var(--sidebar-bg)',
          active: 'var(--sidebar-active)',
          text: 'var(--sidebar-text)',
          muted: 'var(--sidebar-muted)',
          border: 'var(--sidebar-border)',
        },
        status: {
          success: '#16834D',
          warning: '#A97018',
          danger: '#C84242',
          info: '#3268A8',
          inspection: '#8560B1',
          refurb: '#B66F2E',
          reserved: '#8A64AD',
          ready: '#167D73',
          sold: '#287C50',
          transit: '#247B92',
        },
      },
      borderRadius: {
        lg: '12px',
        md: '10px',
        sm: '6px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(32, 45, 51, 0.04), 0 1px 3px rgba(32, 45, 51, 0.06)',
        elevated: '0 8px 24px -4px rgba(32, 45, 51, 0.10), 0 2px 6px rgba(32, 45, 51, 0.06)',
      },
    },
  },
  plugins: [],
};
