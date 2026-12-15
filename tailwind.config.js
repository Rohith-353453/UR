/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        solar: {
          DEFAULT: '#FFDD3E',
          warm: '#FDD34D',
          dim: '#E5C12A',
          cream: '#FFF5BF',
        },
        ink: {
          DEFAULT: '#000000',
          bg: '#0B0B09',
          surface: '#141411',
          elevated: '#1D1D18',
          line: '#2D2D25',
        },
        wall: {
          bg: '#0B0B09',
          surface: '#141411',
          card: '#151512',
          elevated: '#1E1E19',
          border: '#2D2D25',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          'JetBrains Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'monospace',
        ],
      },
      boxShadow: {
        block: '4px 4px 0px #000000',
        'block-lg': '6px 6px 0px #000000',
        'block-yellow': '4px 4px 0px #FFDD3E',
        'block-yellow-lg': '6px 6px 0px #FFDD3E',
        'block-sm': '2px 2px 0px #000000',
        'block-yellow-sm': '2px 2px 0px #FFDD3E',
      },
    },
  },
  plugins: [],
};
