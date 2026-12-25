/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['"Manrope"', '"DM Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        border: 'var(--border)',
        input: 'var(--input)',
        ring: 'var(--ring)',
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        primary: {
          DEFAULT: 'var(--primary)',
          foreground: 'var(--primary-foreground)',
          hover: 'var(--primary-hover)',
        },
        secondary: {
          DEFAULT: 'var(--secondary)',
          foreground: 'var(--secondary-foreground)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          foreground: 'var(--accent-foreground)',
          bg: 'var(--accent-bg)',
        },
        violet: {
          brand: 'var(--violet-brand)',
        },
        muted: {
          DEFAULT: 'var(--muted)',
          foreground: 'var(--muted-foreground)',
        },
        card: {
          DEFAULT: 'var(--card)',
          foreground: 'var(--card-foreground)',
        },
        popover: {
          DEFAULT: 'var(--popover)',
          foreground: 'var(--popover-foreground)',
        },
        sidebar: {
          DEFAULT: 'var(--sidebar-bg)',
          active: 'var(--sidebar-active-bg)',
          'active-text': 'var(--sidebar-active-text)',
          border: 'var(--sidebar-border)',
          text: 'var(--sidebar-text)',
          muted: 'var(--sidebar-muted)',
        },
        status: {
          success: 'var(--success)',
          info: 'var(--info)',
          warning: 'var(--warning)',
          error: 'var(--error)',
        },
      },
      borderRadius: {
        card: '10px',
        btn: '8px',
        input: '8px',
        lg: '10px',
        md: '8px',
        sm: '6px',
      },
      spacing: {
        sidebar: '264px',
        'sidebar-collapsed': '72px',
        header: '64px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(23, 23, 45, 0.04), 0 1px 3px rgba(23, 23, 45, 0.06)',
        elevated: '0 4px 12px rgba(23, 23, 45, 0.08), 0 2px 4px rgba(23, 23, 45, 0.04)',
      },
    },
  },
  plugins: [],
};
