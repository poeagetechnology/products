/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Noto Sans Tamil', 'system-ui', 'sans-serif'],
        heading: ['Plus Jakarta Sans', 'Noto Sans Tamil', 'Inter', 'sans-serif'],
        mono: ['IBM Plex Mono', 'monospace'],
      },
      colors: {
        indigo: {
          academic: '#4338CA',
        },
        navy: {
          academic: '#172554',
        },
        emerald: {
          academic: '#059669',
        },
        gold: {
          academic: '#D97706',
        },
        surface: {
          light: '#F5F7FB',
          card: '#FFFFFF',
          dark: '#0B1220',
          sidebar: '#111A2C',
          darkcard: '#162033',
          elevated: '#1E293B',
        },
      },
      borderRadius: {
        card: '12px',
      },
    },
  },
  plugins: [],
};
