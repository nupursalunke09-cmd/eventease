/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#061121',
          900: '#0B1B34',
          800: '#122645',
          700: '#1A345C',
          600: '#264675',
        },
        gold: {
          100: '#F7EFE0',
          200: '#EEDDB8',
          300: '#E0C387',
          400: '#D4B26C',
          500: '#C9A45C',
          600: '#B08B40',
          700: '#8C6C2D',
        },
        ivory: {
          50: '#FCFAF7',
          100: '#F7F3EC',
          200: '#EFE7DA',
          300: '#E2D6C2',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', '"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        luxury: '0 20px 50px -20px rgba(11, 27, 52, 0.16)',
        'luxury-lg': '0 30px 70px -25px rgba(6, 17, 33, 0.28)',
        gold: '0 12px 30px -10px rgba(201, 164, 92, 0.45)',
      },
      backgroundImage: {
        'gold-gradient': 'linear-gradient(135deg, #E0C387 0%, #C9A45C 48%, #B08B40 100%)',
        'navy-gradient': 'linear-gradient(160deg, #061121 0%, #0B1B34 55%, #122645 100%)',
      },
    },
  },
  plugins: [],
};
