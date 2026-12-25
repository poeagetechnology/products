/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        heading: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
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
          hover: 'var(--poeage-primary-hover)',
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
          DEFAULT: 'var(--poeage-sidebar-bg)',
          active: 'var(--poeage-sidebar-active)',
          foreground: 'var(--poeage-sidebar-text)',
          muted: 'var(--poeage-sidebar-muted)',
        },
        gold: {
          DEFAULT: 'var(--poeage-gold)',
          muted: 'var(--poeage-gold-muted)',
        },
        champagne: 'var(--poeage-champagne)',
        ink: 'var(--poeage-deep-ink)',
        success: 'var(--poeage-success)',
        warning: 'var(--poeage-warning)',
        danger: 'var(--poeage-danger)',
        info: 'var(--poeage-info)',
        reserved: 'var(--poeage-reserved)',
        transit: 'var(--poeage-transit)',
        archived: 'var(--poeage-archived)',
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      boxShadow: {
        card: '0 1px 2px rgba(36, 33, 39, 0.04), 0 1px 3px rgba(36, 33, 39, 0.03)',
        elevated: '0 4px 16px rgba(36, 33, 39, 0.08)',
      },
    },
  },
  plugins: [],
};
