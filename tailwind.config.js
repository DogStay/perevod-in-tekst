/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './web/src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          900: '#08090d',
          850: '#0c0e14',
          800: '#11141c',
          700: '#171b26',
          600: '#1f2532',
          500: '#2b3243',
        },
        accent: {
          400: '#7dd3fc',
          500: '#38bdf8',
          600: '#0ea5e9',
        },
        glow: '#a78bfa',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        panel: '0 24px 60px -24px rgba(0,0,0,0.9)',
      },
    },
  },
  plugins: [],
};
