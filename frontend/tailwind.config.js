/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        agri: {
          green: "#01422e",
          'green-light': "#026245",
          'green-dark': "#002a1d",
          gold: "#ecac10",
          'gold-light': "#f3c246",
          'gold-dark': "#c48c08",
          cream: "#eedccd",
          'cream-light': "#fbf8f5",
          'cream-dark': "#dfcbba",
          'deep-dark': "#0c1410",
        }
      },
      fontFamily: {
        heading: ['Merriweather', 'Georgia', 'Cambria', 'serif'],
        serif: ['Merriweather', 'Georgia', 'Cambria', 'serif'],
        body: ['"Source Sans 3"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        sans: ['"Source Sans 3"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      }
    },
  },
  plugins: [],
};
