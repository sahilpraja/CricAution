/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cric: {
          navy: '#070d19',
          surface: '#0f172a',
          card: '#111b2e',
          border: '#1e293b',
          green: '#10b981',
          'green-bright': '#22c55e',
          gold: '#f59e0b',
          'gold-light': '#fbbf24',
          cyan: '#06b6d4',
          accent: '#e11d48'
        }
      }
    },
  },
  plugins: [],
}
