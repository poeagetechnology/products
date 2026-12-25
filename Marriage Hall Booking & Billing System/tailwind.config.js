export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Tamil"', 'system-ui', 'sans-serif'],
        heading: ['Manrope', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        background: 'var(--bg-main)',
        surface: 'var(--bg-card)',
        'surface-secondary': 'var(--bg-secondary)',
        sidebar: 'var(--bg-sidebar)',
        'sidebar-active': 'var(--bg-sidebar-active)',
        'sidebar-active-text': 'var(--text-sidebar-active)',
        primary: {
          DEFAULT: 'var(--color-primary)',
          hover: 'var(--color-primary-hover)',
          foreground: 'var(--color-primary-fg)',
        },
        secondary: {
          DEFAULT: 'var(--color-secondary)',
          foreground: 'var(--color-secondary-fg)',
        },
        gold: {
          DEFAULT: 'var(--color-gold)',
          bg: 'var(--color-gold-bg)',
        },
        foreground: 'var(--text-primary)',
        'foreground-secondary': 'var(--text-secondary)',
        muted: 'var(--text-muted)',
        border: 'var(--border-color)',
        success: 'var(--color-success)',
        info: 'var(--color-info)',
        warning: 'var(--color-warning)',
        danger: 'var(--color-danger)',
      },
      borderRadius: {
        card: '10px',
        control: '7px',
      },
    },
  },
  plugins: [],
};
