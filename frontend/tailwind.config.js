/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: {
          dark: "#07090F",
          light: "#F8FAFC",
        },
        surface: {
          dark: "#0D111C",
          elevated: "#131927",
          light: "#FFFFFF",
        },
        ink: {
          dark: "#F4F6FA",
          light: "#0F172A",
          muted: "#94A3B8",
        },
        horizon: {
          sky: "#38BDF8",
          cyan: "#22D3EE",
          amber: "#F59E0B",
        },
      },
      fontFamily: {
        display: ["Fraunces", "Georgia", "serif"],
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      borderRadius: {
        card: "1.25rem",
        pill: "9999px",
      },
      spacing: {
        18: "4.5rem",
        22: "5.5rem",
      },
    },
  },
  plugins: [],
};
