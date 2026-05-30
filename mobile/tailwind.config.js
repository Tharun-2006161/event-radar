/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: {
          50: "#EEE5FF",
          100: "#D4C2FF",
          200: "#B794FF",
          300: "#9A66FF",
          400: "#8347FF",
          500: "#6C28FF",
          600: "#5A1EDB",
          700: "#4815B7",
          800: "#370E93",
          900: "#280A6F",
        },
        dark: {
          50: "#E8E6ED",
          100: "#C5C0D0",
          200: "#9E96B0",
          300: "#776C90",
          400: "#594D78",
          500: "#3B2F60",
          600: "#352A58",
          700: "#2D234E",
          800: "#251C44",
          900: "#0F0D23",
        },
        accent: {
          coral: "#FF6B6B",
          amber: "#FFB347",
          teal: "#4ECDC4",
          sky: "#45B7D1",
        },
      },
      fontFamily: {
        sans: ["Inter_400Regular", "System"],
        medium: ["Inter_500Medium", "System"],
        semibold: ["Inter_600SemiBold", "System"],
        bold: ["Inter_700Bold", "System"],
      },
    },
  },
  plugins: [],
};
