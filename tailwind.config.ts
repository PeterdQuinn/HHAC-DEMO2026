import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#E8581A',
          50:  '#FEF3EE',
          100: '#FDE3D0',
          200: '#FBC5A1',
          500: '#E8581A',
          600: '#C4420F',
          700: '#9D3209',
        },
        sidebar: {
          bg:      '#0C0D10',
          hover:   '#15161B',
          active:  '#1A1B21',
          border:  '#1F2028',
          muted:   '#555665',
          text:    '#9A9AAF',
        },
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease both',
        'slide-up': 'slideUp 0.4s ease both',
      },
      keyframes: {
        fadeIn:  { from: { opacity: '0' },                   to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(12px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
      },
    },
  },
  plugins: [],
}

export default config
