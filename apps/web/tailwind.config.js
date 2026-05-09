/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        "bg-primary": "#0a0a0f",
        "bg-surface": "#13131a",
        "bg-elevated": "#1c1c26",
        "accent-primary": "#e8ff47",
        "accent-secondary": "#ff6b35",
        "text-primary": "#f0f0f0",
        "text-muted": "#666680",
        border: "#2a2a38",
      },
      fontFamily: {
        display: ['"Bebas Neue"', "sans-serif"],
        serif: ['"Playfair Display"', "serif"],
        sans: ['"DM Sans"', "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
    },
  },
  plugins: [],
};
