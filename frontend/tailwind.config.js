/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: '#0B0F14',
        sidebar: '#101720',
        card: '#151D27',
        surface: '#1B2632',
        accent: {
          primary: '#38D9A9',
          secondary: '#55A6FF',
        },
        status: {
          success: '#2ECC71',
          warning: '#F4B740',
          error: '#FF5C68',
        },
        txt: {
          primary: '#F1F5F9',
          secondary: '#94A3B8',
          muted: '#64748B',
        }
      }
    },
  },
  plugins: [],
}
