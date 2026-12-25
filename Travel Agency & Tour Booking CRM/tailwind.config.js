/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        heading: ['Sora', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        background: 'var(--bg-app)',
        surface: 'var(--bg-surface)',
        'surface-secondary': 'var(--bg-surface-secondary)',
        sidebar: 'var(--bg-sidebar)',
        'sidebar-active': 'var(--bg-sidebar-active)',
        foreground: 'var(--text-primary)',
        'muted-foreground': 'var(--text-secondary)',
        'subtle-foreground': 'var(--text-muted)',
        border: 'var(--border-color)',
        primary: {
          DEFAULT: 'var(--color-primary)',
          hover: 'var(--color-primary-hover)',
          foreground: '#FFFFFF',
        },
        secondary: {
          DEFAULT: 'var(--color-secondary)',
          foreground: '#FFFFFF',
        },
        accent: {
          DEFAULT: 'var(--color-accent)',
          foreground: '#FFFFFF',
        },
        success: {
          DEFAULT: 'var(--color-success)',
          foreground: '#FFFFFF',
        },
        warning: {
          DEFAULT: 'var(--color-warning)',
          foreground: '#FFFFFF',
        },
        danger: {
          DEFAULT: 'var(--color-danger)',
          foreground: '#FFFFFF',
        },
        info: {
          DEFAULT: 'var(--color-info)',
          foreground: '#FFFFFF',
        },
        ring: 'var(--color-focus)',
      },
      borderRadius: {
        card: '12px',
        btn: '8px',
        input: '8px',
        dialog: '14px',
      },
      boxShadow: {
        card: '0 1px 3px rgba(15, 35, 58, 0.05), 0 1px 2px rgba(15, 35, 58, 0.03)',
        elevated: '0 8px 24px rgba(15, 35, 58, 0.09), 0 2px 6px rgba(15, 35, 58, 0.04)',
      },
      spacing: {
        sidebar: '252px',
        'sidebar-collapsed': '72px',
        header: '64px',
      },
    },
  },
  plugins: [],
};
