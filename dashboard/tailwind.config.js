/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        ui: {
          bg: '#000000',
          panel: '#0c0c12',
          raised: '#12121c',
          inset: '#08080f',
          edge: '#2a4f5c',
          line: '#1c1c28',
          ink: '#ffffff',
          text: '#f1f5f9',
          muted: '#cbd5e1',
          dim: '#94a3b8',
        },
        neon: {
          cyan: '#22d3ee',
          bright: '#67e8f9',
          magenta: '#e879f9',
          pink: '#f472b6',
        },
        graphite: {
          975: '#020617',
          950: '#0f172a',
          925: '#0c1222',
          900: '#111827',
          850: '#151c2c',
          800: '#1e293b',
          750: '#243146',
          700: '#334155',
          600: '#475569',
          500: '#64748b',
          400: '#94a3b8',
          300: '#cbd5e1',
          200: '#e2e8f0',
        },
        alloy: {
          DEFAULT: '#22d3ee',
          dim: '#0891b2',
          surface: '#0c1222',
          line: '#164e63',
          ink: '#fafafa',
          muted: '#94a3b8',
          accent: '#22d3ee',
          good: '#2dd4bf',
          warn: '#fbbf24',
          bad: '#fb7185',
          trace: '#e879f9',
        },
      },
      boxShadow: {
        panel:
          '0 0 0 1px rgba(34,211,238,0.22), 0 0 36px rgba(34,211,238,0.1), inset 0 1px 0 rgba(255,255,255,0.06)',
        glowCyan: '0 0 24px rgba(34,211,238,0.55), 0 0 48px rgba(34,211,238,0.2)',
        glowMagenta: '0 0 20px rgba(232,121,249,0.45)',
        glowSoft: '0 0 16px rgba(34,211,238,0.25)',
      },
    },
  },
  plugins: [],
};
