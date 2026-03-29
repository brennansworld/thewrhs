/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        wrhs: {
          bg:        '#07090c',
          surface:   '#0d1117',
          surface2:  '#131920',
          surface3:  '#1a2330',
          border:    '#1e2d3d',
          border2:   '#253444',
          accent:    '#00e5c0',
          blue:      '#3d9eff',
          gold:      '#f5c842',
          red:       '#ff4d6a',
          orange:    '#ff7b3d',
          purple:    '#a78bfa',
          text:      '#dde5ef',
          text2:     '#8fa3b8',
          muted:     '#4a5f72',
        },
      },
      fontFamily: {
        display: ['"Bebas Neue"', 'sans-serif'],
        sans:    ['"DM Sans"', 'sans-serif'],
        mono:    ['"DM Mono"', 'monospace'],
      },
      fontSize: {
        'hero':  ['64px', { lineHeight: '1', letterSpacing: '3px' }],
        'stat':  ['48px', { lineHeight: '1', letterSpacing: '2px' }],
        'title': ['32px', { lineHeight: '1.1', letterSpacing: '3px' }],
      },
      borderRadius: {
        DEFAULT: '4px',
        'md':    '8px',
        'lg':    '12px',
      },
      transitionDuration: {
        'fast':    '120ms',
        'default': '200ms',
        'slow':    '350ms',
      },
      transitionTimingFunction: {
        'wrhs': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      animation: {
        'fade-up':  'fadeUp 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'pulse-dot': 'pulseDot 2s ease-in-out infinite',
        'count-up': 'countUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
      keyframes: {
        fadeUp: {
          '0%':   { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseDot: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0.3' },
        },
        countUp: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
