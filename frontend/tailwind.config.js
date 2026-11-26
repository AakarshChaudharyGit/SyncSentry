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
        display: ['Syne', 'Space Grotesk', 'sans-serif'],
        tech: ['Space Grotesk', 'sans-serif'],
        sans: ['Plus Jakarta Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        background: '#08090C',
        surface: {
          DEFAULT: '#111319',
          elevated: '#191C25',
          subtle: '#14161F',
          highlight: '#222634',
        },
        border: {
          DEFAULT: '#1E222D',
          muted: '#151821',
          bright: '#2D3445',
          lime: 'rgba(199, 255, 74, 0.3)',
        },
        accent: {
          lime: '#C7FF4A',
          'lime-glow': 'rgba(199, 255, 74, 0.15)',
          violet: '#A78BFA',
          'violet-glow': 'rgba(167, 139, 250, 0.15)',
          cyan: '#69DDF5',
          'cyan-glow': 'rgba(105, 221, 245, 0.15)',
        },
        status: {
          success: '#00E599',
          warning: '#FFB800',
          error: '#FF4B55',
          info: '#69DDF5',
        },
        txt: {
          primary: '#F4F4F5',
          secondary: '#9296A3',
          muted: '#636779',
          accent: '#C7FF4A',
        }
      },
      boxShadow: {
        'glow-lime': '0 0 24px -4px rgba(199, 255, 74, 0.25)',
        'glow-violet': '0 0 24px -4px rgba(167, 139, 250, 0.25)',
        'glow-cyan': '0 0 24px -4px rgba(105, 221, 245, 0.25)',
        'cyber-card': '0 4px 20px -2px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.03)',
      },
      backgroundImage: {
        'grid-pattern': "radial-gradient(circle at 1px 1px, rgba(255, 255, 255, 0.04) 1px, transparent 0)",
        'cyber-gradient': 'linear-gradient(135deg, rgba(199, 255, 74, 0.08) 0%, rgba(167, 139, 250, 0.04) 50%, transparent 100%)',
        'subtle-glow': 'radial-gradient(circle at top right, rgba(199, 255, 74, 0.06), transparent 50%)',
      }
    },
  },
  plugins: [],
}
