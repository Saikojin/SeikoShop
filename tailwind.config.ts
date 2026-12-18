import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./scripts/**/*.{js,ts}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: "#08080a",
          900: "#0e0e12",
          850: "#131318",
          800: "#191920",
          700: "#24242e",
        },
        ivory: {
          50: "#faf7f2",
          100: "#f2ece1",
          200: "#dfd5c5",
          300: "#b8aea0",
          400: "#8c8478",
        },
        ember: {
          400: "#e09f5a",
          500: "#c9823c",
          600: "#a86426",
        },
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        gallery:
          "0 1px 2px rgba(0, 0, 0, 0.35), 0 12px 32px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.06)",
        elevated:
          "0 2px 6px rgba(0, 0, 0, 0.45), 0 20px 48px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.09)",
      },
    },
  },
  plugins: [],
};

export default config;
