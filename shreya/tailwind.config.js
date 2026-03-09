/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        penn: {
          red: '#990000',
          blue: '#011F5B',
          lightblue: '#82AFD3',
        },
      },
    },
  },
  plugins: [],
};
