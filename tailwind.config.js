/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg:           '#0e0e10',
        surface:      '#16161a',
        surface2:     '#1c1c22',
        border:       '#2a2a34',
        accent:       '#7c6aff',
        'accent-dim': 'rgba(124,106,255,0.12)',
        text:         '#e2e2e8',
        'text-dim':   '#6e6e82',
        error:        '#ff6b6b',
        success:      '#6bffb8',
      },
      fontFamily: {
        mono: ["'Departure Mono'", "'Courier New'", 'monospace'],
        sans: ["'DM Sans'", 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
