import type { Config } from 'tailwindcss'

// Styles live in app/globals.css. Tailwind only provides the reset and small layout helpers.
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { ink: '#1B1722', muted: '#5E586B', line: '#E6E3EC', tint: '#F1EFF5', danger: '#C4271A' },
      fontFamily: { sans: ['var(--font-gabarito)', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
}

export default config
