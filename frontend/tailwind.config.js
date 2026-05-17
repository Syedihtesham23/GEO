/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        brand: {
          50:  '#eef2ff',
          100: '#e0e7ff',
          200: '#c7d2fe',
          300: '#a5b4fc',
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          800: '#3730a3',
          900: '#312e81',
          950: '#1e1b4b',
        },
        accent: {
          400: '#c084fc',
          500: '#a855f7',
          600: '#9333ea',
        },
        cyber: {
          400: '#22d3ee',
          500: '#06b6d4',
          600: '#0891b2',
        },
        surface: {
          900: '#0a0a0f',
          800: '#0f0f1a',
          700: '#12121f',
          600: '#1a1a2e',
          500: '#1e1e35',
          400: '#252540',
          300: '#2d2d50',
        },
        success: { 400: '#4ade80', 500: '#22c55e' },
        warning: { 400: '#fbbf24', 500: '#f59e0b' },
        danger:  { 400: '#f87171', 500: '#ef4444' },
      },
      backgroundImage: {
        'gradient-brand':    'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #06b6d4 100%)',
        'gradient-dark':     'linear-gradient(135deg, #0a0a0f 0%, #0f0f1a 50%, #12121f 100%)',
        'gradient-card':     'linear-gradient(135deg, rgba(99,102,241,0.08) 0%, rgba(139,92,246,0.05) 100%)',
        'gradient-glow':     'radial-gradient(ellipse at center, rgba(99,102,241,0.15) 0%, transparent 70%)',
      },
      boxShadow: {
        'glow':        '0 0 20px rgba(99,102,241,0.4)',
        'glow-lg':     '0 0 40px rgba(99,102,241,0.3)',
        'glow-cyber':  '0 0 20px rgba(6,182,212,0.4)',
        'glow-green':  '0 0 20px rgba(74,222,128,0.4)',
        'card':        '0 4px 24px rgba(0,0,0,0.4)',
        'card-hover':  '0 8px 32px rgba(0,0,0,0.6)',
        'glass':       '0 8px 32px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.05)',
      },
      animation: {
        'pulse-slow':   'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
        'spin-slow':    'spin 4s linear infinite',
        'float':        'float 6s ease-in-out infinite',
        'glow-pulse':   'glow-pulse 2s ease-in-out infinite',
        'slide-up':     'slide-up 0.3s ease-out',
        'fade-in':      'fade-in 0.4s ease-out',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%':      { transform: 'translateY(-10px)' },
        },
        'glow-pulse': {
          '0%, 100%': { boxShadow: '0 0 20px rgba(99,102,241,0.4)' },
          '50%':      { boxShadow: '0 0 40px rgba(99,102,241,0.7)' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to:   { opacity: '1' },
        },
      },
      backdropBlur: { xs: '2px' },
      borderRadius: { '2xl': '1rem', '3xl': '1.5rem', '4xl': '2rem' },
    },
  },
  plugins: [],
};
