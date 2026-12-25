/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        border: 'var(--border)',
        input: 'var(--input)',
        ring: 'var(--ring)',
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        primary: {
          DEFAULT: 'var(--primary)',
          foreground: 'var(--primary-foreground)',
        },
        secondary: {
          DEFAULT: 'var(--secondary)',
          foreground: 'var(--secondary-foreground)',
        },
        destructive: {
          DEFAULT: 'var(--destructive)',
          foreground: 'var(--destructive-foreground)',
        },
        muted: {
          DEFAULT: 'var(--muted)',
          foreground: 'var(--muted-foreground)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          foreground: 'var(--accent-foreground)',
        },
        popover: {
          DEFAULT: 'var(--popover)',
          foreground: 'var(--popover-foreground)',
        },
        card: {
          DEFAULT: 'var(--card)',
          foreground: 'var(--card-foreground)',
        },
        poeage: {
          teal: '#277D76',
          forest: '#28544B',
          lavender: '#8875C7',
          apricot: '#F2B78D',
          sunshine: '#E8C76C',
          bg: '#F8FAF7',
          surface: '#FFFFFF',
          text: '#24362F',
          muted: '#69796F',
          border: '#DDE8E0',
          darkBg: '#101C1A',
          darkSidebar: '#172A25',
          darkSurface: '#20342E',
          darkElevated: '#2B4139',
          darkBorder: '#3B5147',
          darkText: '#F1F7F3',
          darkMuted: '#A8BDB2',
          darkAccent: '#6DD0B8',
        },
      },
      fontFamily: {
        heading: ['"Nunito Sans"', 'Inter', '"Noto Sans Tamil"', 'system-ui', 'sans-serif'],
        body: ['Inter', '"Noto Sans Tamil"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        lg: '0.75rem',
        md: '0.5rem',
        sm: '0.375rem',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.2s ease-out',
      },
    },
  },
  plugins: [],
};
