/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        space: {
          950: '#060913',
          900: '#0A0F1D',
          850: '#111827',
          800: '#1F293D',
          700: '#334155',
          border: 'rgba(255, 255, 255, 0.1)',
        },
        cyan: {
          400: '#22d3ee',
          500: '#06b6d4',
          glow: 'rgba(6, 182, 212, 0.35)',
        },
        violet: {
          400: '#a78bfa',
          500: '#8b5cf6',
          glow: 'rgba(139, 92, 246, 0.35)',
        },
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      backdropBlur: {
        glass: '20px',
      },
      boxShadow: {
        glass: '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
        glow: '0 0 25px rgba(6, 182, 212, 0.25)',
      },
    },
  },
  plugins: [],
};
