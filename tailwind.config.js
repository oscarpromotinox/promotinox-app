/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-pjs)', 'system-ui', 'sans-serif'],
      },
      colors: {
        primary:       '#00AEEF',
        'primary-d':   '#0092C8',
        'primary-pale':'#E5F7FD',
        navy:          '#081929',
        surface:       '#F3F7FB',
        'c-border':    '#DDE4EE',
        fg:            '#1B2433',
        fg2:           '#5C6A7E',
        fg3:           '#9AA4B2',
        'st-fab':      '#D97706',
        'st-fab-bg':   '#FEF3C7',
        'st-ins':      '#2563EB',
        'st-ins-bg':   '#DBEAFE',
        'st-ent':      '#059669',
        'st-ent-bg':   '#D1FAE5',
      },
    },
  },
  plugins: [],
}
