/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace']
      },
      colors: {
        base: {
          DEFAULT: '#0B1120',
          deep: '#060B15',
          alt: '#0D1526'
        },
        panel: {
          DEFAULT: '#131E36',
          alt: '#182441',
          hover: '#1E2C4C',
          deep: '#0E1830'
        },
        line: {
          DEFAULT: 'rgba(148,163,184,0.18)',
          strong: 'rgba(148,163,184,0.38)'
        },
        brand: {
          DEFAULT: '#22D3EE',
          strong: '#7FE3F5',
          soft: 'rgba(34,211,238,0.14)'
        },
        safe: {
          DEFAULT: '#34D399',
          strong: '#6EE7B7',
          soft: 'rgba(52,211,153,0.14)'
        },
        suspicious: {
          DEFAULT: '#FBBF24',
          strong: '#FDE68A',
          soft: 'rgba(251,191,36,0.14)'
        },
        malicious: {
          DEFAULT: '#F87171',
          strong: '#FCA5A5',
          soft: 'rgba(248,113,113,0.14)'
        }
      },
      boxShadow: {
        card: 'inset 0 1px 0 0 rgba(255,255,255,0.04), 0 12px 32px -16px rgba(0,0,0,0.55)',
        glow: '0 0 0 1px rgba(34,211,238,0.35), 0 10px 28px -10px rgba(34,211,238,0.4)',
        'glow-green': '0 0 0 1px rgba(52,211,153,0.3), 0 10px 24px -10px rgba(52,211,153,0.35)',
        'glow-red': '0 0 0 1px rgba(248,113,113,0.3), 0 10px 24px -10px rgba(248,113,113,0.35)',
        'glow-amber': '0 0 0 1px rgba(251,191,36,0.3), 0 10px 24px -10px rgba(251,191,36,0.35)'
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        },
        'pulse-ring': {
          '0%': { boxShadow: '0 0 0 0 rgba(34,211,238,0.4)' },
          '70%': { boxShadow: '0 0 0 8px rgba(34,211,238,0)' },
          '100%': { boxShadow: '0 0 0 0 rgba(34,211,238,0)' }
        },
        'scan-sweep': {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' }
        }
      },
      animation: {
        'fade-up': 'fade-up 0.35s ease-out both',
        'pulse-ring': 'pulse-ring 1.6s cubic-bezier(0.4,0,0.6,1) infinite'
      }
    }
  },
  plugins: []
}
