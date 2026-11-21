/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        "doom-yellow": "#FFB800",
        "doom-black": "#111111",
        "doom-green": "#25D366",
      },
    },
  },
  plugins: [],
};