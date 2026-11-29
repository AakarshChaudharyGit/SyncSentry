/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        tech: ['JetBrains Mono', 'monospace'],
        sans: ['Plus Jakarta Sans', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        background: '#0C0F12',
        sidebar: '#101419',
        surface: {
          DEFAULT: '#151A20',
          elevated: '#1B2229',
          subtle: '#12161C',
          highlight: '#202832',
        },
        border: {
          DEFAULT: '#29313A',
          muted: '#1F252D',
          bright: '#3A4552',
          lime: 'rgba(181, 214, 122, 0.4)',
        },
        accent: {
          lime: '#B5D67A',
          'lime-glow': 'rgba(181, 214, 122, 0.12)',
          cyan: '#70CBE0',
          purple: '#AA8AE8',
          green: '#91C995',
          violet: '#AA8AE8',
        },
        status: {
          success: '#91C995',
          warning: '#D9AD69',
          error: '#E87979',
          info: '#70CBE0',
        },
        txt: {
          primary: '#F3F5F2',
          secondary: '#A5ADB6',
          muted: '#6E7782',
          accent: '#B5D67A',
        },
      },
      boxShadow: {
        'glow-lime': '0 0 16px -4px rgba(181, 214, 122, 0.2)',
        'panel': '0 4px 20px -4px rgba(0, 0, 0, 0.5)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
    },
  },
  plugins: [],
}
