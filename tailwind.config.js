/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Near-black studio ground, layered panels, hairline rules.
        // Deliberately NOT named `base` — that would collide with Tailwind's
        // `text-base` font-size utility and silently repaint body copy.
        ground: '#040508',
        surface: '#0B0C0F',
        'surface-2': '#131415',
        line: {
          DEFAULT: '#24262E',
          soft: '#1A1C21',
          strong: '#2F323B',
        },
        // Ember accent — used sparingly, as punctuation.
        accent: {
          DEFAULT: '#FF4B2F',
          soft: '#FF6B50',
        },
        ink: {
          DEFAULT: '#D2D2D2',
          bright: '#F7F7F7',
          soft: '#C3C3C3',
          dim: '#8A8C93',
          faint: '#434343',
        },
      },
      fontFamily: {
        // Manrope carries both headlines and body copy,
        // mono for labels, editorial serif for accent words.
        display: ['"Manrope Variable"', 'Manrope', '"Helvetica Neue"', 'Helvetica', 'sans-serif'],
        sans: ['"Manrope Variable"', 'Manrope', '"Helvetica Neue"', 'Helvetica', 'Arial', 'sans-serif'],
        mono: ['"Martian Mono Variable"', '"Martian Mono"', 'ui-monospace', 'monospace'],
        editorial: ['"Instrument Serif"', 'Georgia', 'serif'],
      },
      fontSize: {
        // Fluid, poster-scale display sizes.
        mega: ['clamp(3rem, 12.5vw, 12.5rem)', { lineHeight: '0.85', letterSpacing: '-0.045em' }],
        display: ['clamp(2.5rem, 7.5vw, 7rem)', { lineHeight: '0.92', letterSpacing: '-0.04em' }],
        'display-sm': ['clamp(2rem, 4.6vw, 3.75rem)', { lineHeight: '0.98', letterSpacing: '-0.035em' }],
        micro: ['0.625rem', { lineHeight: '1.1', letterSpacing: '0.16em' }],
      },
      letterSpacing: {
        tightest: '-0.05em',
        label: '0.16em',
        wider2: '0.24em',
      },
      maxWidth: {
        content: '1200px',
        wide: '1600px',
      },
      spacing: {
        gutter: 'clamp(1.25rem, 3.5vw, 3.5rem)',
      },
      transitionTimingFunction: {
        studio: 'cubic-bezier(0.22, 1, 0.36, 1)',
        wipe: 'cubic-bezier(0.76, 0, 0.24, 1)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        marquee: {
          '0%': { transform: 'translate3d(0,0,0)' },
          '100%': { transform: 'translate3d(-50%,0,0)' },
        },
        'marquee-rev': {
          '0%': { transform: 'translate3d(-50%,0,0)' },
          '100%': { transform: 'translate3d(0,0,0)' },
        },
        float: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        'spin-slow': {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        blink: {
          '0%,100%': { opacity: '1' },
          '50%': { opacity: '0.25' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.8s cubic-bezier(0.22,1,0.36,1) both',
        marquee: 'marquee 38s linear infinite',
        'marquee-rev': 'marquee-rev 38s linear infinite',
        float: 'float 6s ease-in-out infinite',
        'spin-slow': 'spin-slow 18s linear infinite',
        blink: 'blink 2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
