/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        cairo: ['Cairo', 'Tajawal', 'sans-serif'],
        tajawal: ['Tajawal', 'Cairo', 'sans-serif'],
        jakarta: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
        inter: ['Inter', '"Plus Jakarta Sans"', 'sans-serif'],
      },
      colors: {
        champagne: {
          DEFAULT: '#B89328',
          hover: '#9A7A1F',
          dark: '#D4AF37',
          light: '#F2E3AE',
        },
        lightbg: '#F8F9FA',
        darkbg: '#09090B',
        darkcard: '#121216',
      },
      boxShadow: {
        card: '0 2px 12px -2px rgba(15, 23, 42, 0.06), 0 1px 3px rgba(15, 23, 42, 0.04)',
        luxury: '0 24px 56px -14px rgba(15, 23, 42, 0.16)',
        'luxury-dark': '0 24px 56px -14px rgba(0, 0, 0, 0.85)',
      },
    },
  },
  plugins: [],
};
