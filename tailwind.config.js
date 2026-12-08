/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Tajawal', 'sans-serif'],
        mushaf: [
          'KFGQPC Warsh',
          'Scheherazade New',
          'Amiri Quran',
          'Noto Naskh Arabic',
          'Tajawal',
          'serif'
        ],
        quran: ['Scheherazade New', 'Amiri Quran', 'Noto Naskh Arabic', 'Amiri', 'serif']
      },
      colors: {
        cream: {
          50: '#FDFBF7',
          100: '#F8F4EA',
          200: '#EFE7D6',
          300: '#E2D4B7'
        },
        emerald: {
          800: '#065F46',
          900: '#044735',
          950: '#022C22'
        },
        gold: {
          400: '#D4AF37',
          500: '#B59020',
          600: '#8F6F12'
        }
      }
    }
  },
  plugins: []
};
