/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        base: '#0C0E12',
        surface: '#13171E',
        elevated: '#1A2030',
        overlay: '#222A3A',
        line: {
          DEFAULT: 'rgba(255,255,255,0.06)',
          md: 'rgba(255,255,255,0.10)',
          lg: 'rgba(255,255,255,0.16)',
        },
        text: {
          primaire: '#F1F5F9',
          secondaire: '#64748B',
          muet: '#334155',
        },
        zone: {
          1: '#F97316',
          2: '#3B82F6',
          3: '#10B981',
        },
        statut: {
          conforme: '#22C55E',
          nc: '#EF4444',
          achevee: '#60A5FA',
          encours: '#475569',
        },
        controle: {
          pa: '#A78BFA',
          pc: '#38BDF8',
        },
        priorite: {
          haute: '#EF4444',
          normale: '#F59E0B',
          basse: '#22C55E',
        },
        telegram: '#29B6F6',
        chef: '#3B82F6',
        terrain: '#F97316',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        card: '8px',
        chip: '6px',
        input: '4px',
      },
      transitionDuration: {
        120: '120ms',
      },
    },
  },
  plugins: [],
};
