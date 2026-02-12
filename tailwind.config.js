/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          red: '#B22234',
          'red-dark': '#8B1A28',
          'red-light': '#D4394D',
          navy: '#1B2A4A',
          'navy-dark': '#0F1D36',
          'navy-light': '#2D4470',
          cream: '#FAF8F5',
          'cream-dark': '#F0EDE8',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
