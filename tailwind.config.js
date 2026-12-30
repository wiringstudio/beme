/** @type {import('tailwindcss').Config} */
export default {
  // Wajib 'class' agar toggle tema terang/gelap di App.jsx bekerja akurat
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,jsx}',
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};