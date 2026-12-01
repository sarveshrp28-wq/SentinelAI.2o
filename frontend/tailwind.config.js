/** @type {import('tailwindcss').Config} */
const variableColor = (name) => `rgb(var(${name}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace']
      },
      colors: {
        base: {
          DEFAULT: variableColor('--base'),
          deep: variableColor('--base-deep'),
          alt: variableColor('--base-alt')
        },
        panel: {
          DEFAULT: variableColor('--panel'),
          alt: variableColor('--panel-alt'),
          hover: variableColor('--panel-hover'),
          deep: variableColor('--panel-deep')
        },
        line: {
          DEFAULT: variableColor('--line'),
          strong: variableColor('--line-strong')
        },
        brand: {
          DEFAULT: variableColor('--brand'),
          strong: variableColor('--brand-strong'),
          soft: variableColor('--brand-soft')
        },
        safe: {
          DEFAULT: variableColor('--safe'),
          strong: variableColor('--safe-strong'),
          soft: variableColor('--safe-soft')
        },
        suspicious: {
          DEFAULT: variableColor('--suspicious'),
          strong: variableColor('--suspicious-strong'),
          soft: variableColor('--suspicious-soft')
        },
        malicious: {
          DEFAULT: variableColor('--malicious'),
          strong: variableColor('--malicious-strong'),
          soft: variableColor('--malicious-soft')
        },
        slate: {
          50: variableColor('--slate-50'),
          100: variableColor('--slate-100'),
          200: variableColor('--slate-200'),
          300: variableColor('--slate-300'),
          400: variableColor('--slate-400'),
          500: variableColor('--slate-500'),
          600: variableColor('--slate-600'),
          700: variableColor('--slate-700'),
          800: variableColor('--slate-800'),
          900: variableColor('--slate-900'),
          950: variableColor('--slate-950')
        },
        white: variableColor('--strong'),
        strong: variableColor('--strong')
      },
      boxShadow: {
        card: 'var(--card-shadow)',
        glow: '0 0 0 1px rgb(var(--brand) / 0.35), 0 10px 28px -10px rgb(var(--brand) / 0.4)',
        'glow-green': '0 0 0 1px rgb(var(--safe) / 0.3), 0 10px 24px -10px rgb(var(--safe) / 0.35)',
        'glow-red': '0 0 0 1px rgb(var(--malicious) / 0.3), 0 10px 24px -10px rgb(var(--malicious) / 0.35)',
        'glow-amber': '0 0 0 1px rgb(var(--suspicious) / 0.3), 0 10px 24px -10px rgb(var(--suspicious) / 0.35)'
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        },
        'pulse-ring': {
          '0%': { boxShadow: '0 0 0 0 rgb(var(--brand) / 0.4)' },
          '70%': { boxShadow: '0 0 0 8px rgb(var(--brand) / 0)' },
          '100%': { boxShadow: '0 0 0 8px rgb(var(--brand) / 0)' }
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' }
        },
        'slide-in': {
          '0%': { opacity: '0', transform: 'translateX(12px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' }
        }
      },
      animation: {
        'fade-up': 'fade-up 0.35s ease-out both',
        'pulse-ring': 'pulse-ring 1.6s cubic-bezier(0.4,0,0.6,1) infinite',
        shimmer: 'shimmer 1.6s linear infinite',
        'slide-in': 'slide-in 0.25s ease-out both'
      }
    }
  },
  plugins: []
}
