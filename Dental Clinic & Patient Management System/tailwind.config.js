/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        heading: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        primary: {
          DEFAULT: 'var(--color-primary)',
          hover: 'var(--color-primary-hover)',
          foreground: '#FFFFFF',
        },
        secondary: {
          DEFAULT: 'var(--color-secondary)',
          foreground: '#FFFFFF',
        },
        mint: 'var(--color-mint)',
        background: 'var(--color-bg)',
        surface: {
          DEFAULT: 'var(--color-surface)',
          secondary: 'var(--color-surface-secondary)',
        },
        sidebar: {
          DEFAULT: 'var(--color-sidebar)',
          active: 'var(--color-sidebar-active)',
        },
        text: {
          primary: 'var(--color-text-primary)',
          secondary: 'var(--color-text-secondary)',
          muted: 'var(--color-text-muted)',
        },
        border: 'var(--color-border)',
        success: 'var(--color-success)',
        warning: 'var(--color-warning)',
        danger: 'var(--color-danger)',
        info: 'var(--color-info)',
        tooth: {
          base: 'var(--color-tooth-base)',
          selected: 'var(--color-tooth-selected)',
        },
      },
      borderRadius: {
        card: '12px',
        input: '8px',
        button: '8px',
        dialog: '14px',
      },
      boxShadow: {
        soft: '0 1px 3px rgba(16, 24, 32, 0.05), 0 1px 2px rgba(16, 24, 32, 0.04)',
        elevated: '0 10px 28px -8px rgba(16, 24, 32, 0.14), 0 4px 10px -4px rgba(16, 24, 32, 0.08)',
      },
    },
  },
  plugins: [],
};
