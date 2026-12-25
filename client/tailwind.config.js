// One palette for the whole site, taken from the bazaar street on the landing page.
const ink = '#2b2350';
const inkHover = '#40366f';
const sky = '#a9ddf7';

// Tailwind's own colour names are pointed at the street's paint, so a status colour looks the same on every page
const shopGreen = {
  50: '#e9f6f0', 100: '#d4eee1', 200: '#bfe5d0', 300: '#8fcfb0', 400: '#4fa98a', 500: '#1a8270',
  600: '#147565', 700: '#0f6356', 800: '#0c5046', 900: '#093d36', 950: '#062a25',
};
const shopPink = {
  50: '#fdeef4', 100: '#fbd9e6', 200: '#f9bdd3', 300: '#f094b6', 400: '#e5719d', 500: '#d23c78',
  600: '#c2185b', 700: '#a01049', 800: '#820d3b', 900: '#650a2e', 950: '#450620',
};
const shopYellow = {
  50: '#fff6dc', 100: '#ffe9b8', 200: '#ffe08a', 300: '#fbd566', 400: '#f7c948', 500: '#b4620b',
  600: '#a85a08', 700: '#8a4a08', 800: '#6f3b08', 900: '#552d07', 950: '#3a1f05',
};
const shopBlue = {
  50: '#ebf1fc', 100: '#d6e2f8', 200: '#b7ccf2', 300: '#8badea', 400: '#5c8add', 500: '#3f73d3',
  600: '#2f62c9', 700: '#244d9f', 800: '#1d3f82', 900: '#173165', 950: '#0f2145',
};

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        street: {
          ink,
          'ink-hover': inkHover,
          sky,
          cream: '#ffe9b8',
          sun: '#f7c948',
        },
        brand: {
          50: '#e9f6fd',
          100: '#d3edfb',
          200: sky,
          400: '#6cbde8',
          500: '#5a4f8a',
          600: ink,
          700: inkHover,
          900: '#1d1738',
        },
        surface: {
          ground: '#f1f9fe',
          panel: '#ffffff',
          subtle: '#e9f6fd',
          border: '#d5d2e0',
        },
        ink: {
          primary: ink,
          secondary: '#4d4670',
          muted: '#5a5378',
          faint: '#79738f',
        },
        emerald: shopGreen,
        rose: shopPink,
        amber: shopYellow,
        blue: shopBlue,
        indigo: shopBlue,
      },
      fontFamily: {
        sans: ['Hind', 'system-ui', 'sans-serif'],
        display: ['"Baloo 2"', 'system-ui', 'sans-serif'],
        // Amounts, dates and reference numbers use the same font as everything else
        mono: ['Hind', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        // Hind is drawn smaller than most fonts, so small text gets a little more size
        xs: ['0.8125rem', '1.15rem'],
      },
    },
  },
  plugins: [],
}
