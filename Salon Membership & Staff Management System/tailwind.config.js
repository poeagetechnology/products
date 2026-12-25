/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Noto Sans Tamil', 'system-ui', 'sans-serif'],
        heading: ['Sora', 'Inter', 'Noto Sans Tamil', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      colors: {
        border: 'var(--border)',
        input: 'var(--border)',
        ring: 'var(--primary)',
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        primary: {
          DEFAULT: 'var(--primary)',
          hover: 'var(--primary-hover)',
          foreground: '#FFFFFF',
          deep: 'var(--primary-deep)',
        },
        secondary: {
          DEFAULT: 'var(--secondary-surface)',
          foreground: 'var(--foreground)',
        },
        bronze: {
          DEFAULT: 'var(--bronze)',
          gold: 'var(--gold)',
          bg: 'var(--accent-bg)',
        },
        sidebar: {
          DEFAULT: 'var(--sidebar-bg)',
          active: 'var(--sidebar-active)',
          'active-text': 'var(--sidebar-active-text)',
        },
        card: {
          DEFAULT: 'var(--card)',
          foreground: 'var(--foreground)',
        },
        muted: {
          DEFAULT: 'var(--secondary-surface)',
          foreground: 'var(--muted-text)',
        },
        success: {
          DEFAULT: 'var(--success)',
          bg: 'var(--success-bg)',
        },
        info: {
          DEFAULT: 'var(--info)',
          bg: 'var(--info-bg)',
        },
        warning: {
          DEFAULT: 'var(--warning)',
          bg: 'var(--warning-bg)',
        },
        error: {
          DEFAULT: 'var(--error)',
          bg: 'var(--error-bg)',
        },
      },
      borderRadius: {
        card: '10px',
        btn: '8px',
        input: '8px',
      },
      spacing: {
        sidebar: '264px',
        'sidebar-collapsed': '72px',
        header: '64px',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(25, 46, 41, 0.05), 0 4px 12px rgba(25, 46, 41, 0.04)',
        elevated: '0 6px 20px rgba(25, 46, 41, 0.08)',
      },
    },
  },
  plugins: [],
};
