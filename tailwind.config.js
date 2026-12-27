/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          50: "#ecf9f0",
          100: "#d0eeda",
          200: "#a6e0bd",
          300: "#77ce9c",
          400: "#4fb880",
          500: "#40916c",
          600: "#2d6a4f",
          700: "#254f3a",
          800: "#1e3a2c",
          900: "#152b20",
        },
        secondary: {
          50: "#eef4fa",
          100: "#d6e4f2",
          500: "#2b5d8f",
          600: "#224b75",
          700: "#1a3a5a",
          800: "#132a42",
        },
        accent: {
          50: "#fffbeb",
          100: "#fef3c7",
          500: "#d97706",
          600: "#b45309",
          700: "#92400e",
        },
      },
      fontFamily: {
        serif: ['"Playfair Display"', "serif"],
        sans: ['"Poppins"', "sans-serif"],
      },
      backgroundImage: {
        "hero-pattern":
          "linear-gradient(to bottom, rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.6)), url('https://images.pexels.com/photos/1578750/pexels-photo-1578750.jpeg')",
      },
    },
  },
  plugins: [],
};
