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
        // Semantic mood-aware tokens
        canvas: "rgb(var(--bg-canvas-rgb) / <alpha-value>)",
        surface: {
          DEFAULT: "rgb(var(--bg-surface-rgb) / <alpha-value>)",
          alt: "rgb(var(--bg-surface-alt-rgb) / <alpha-value>)",
          hover: "rgb(var(--bg-surface-hover-rgb) / <alpha-value>)",
        },
        ink: {
          DEFAULT: "rgb(var(--text-primary-rgb) / <alpha-value>)",
          secondary: "rgb(var(--text-secondary-rgb) / <alpha-value>)",
          muted: "rgb(var(--text-muted-rgb) / <alpha-value>)",
        },
        accent: {
          DEFAULT: "rgb(var(--accent-rgb) / <alpha-value>)",
          hover: "rgb(var(--accent-hover-rgb) / <alpha-value>)",
          contrast: "rgb(var(--accent-contrast-rgb) / <alpha-value>)",
        },
        // Legacy palette aliases mapped dynamically to active mood tokens
        obsidian: {
          950: "rgb(var(--bg-canvas-rgb) / <alpha-value>)",
          900: "rgb(var(--bg-surface-rgb) / <alpha-value>)",
          850: "rgb(var(--bg-surface-alt-rgb) / <alpha-value>)",
          800: "rgb(var(--bg-surface-hover-rgb) / <alpha-value>)",
          700: "rgb(var(--bg-surface-hover-rgb) / <alpha-value>)",
        },
        ivory: {
          50: "rgb(var(--text-primary-rgb) / <alpha-value>)",
          100: "rgb(var(--text-primary-rgb) / <alpha-value>)",
          200: "rgb(var(--text-secondary-rgb) / <alpha-value>)",
          300: "rgb(var(--text-secondary-rgb) / <alpha-value>)",
          400: "rgb(var(--text-muted-rgb) / <alpha-value>)",
        },
        ember: {
          400: "rgb(var(--accent-rgb) / <alpha-value>)",
          500: "rgb(var(--accent-rgb) / <alpha-value>)",
          600: "rgb(var(--accent-hover-rgb) / <alpha-value>)",
        },
      },
      borderColor: {
        subtle: "var(--border-subtle)",
        strong: "var(--border-strong)",
      },
      fontFamily: {
        serif: ["var(--font-display)", "Georgia", "serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "var(--font-sans)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        gallery: "var(--card-shadow)",
        elevated: "var(--card-shadow)",
      },
    },
  },
  plugins: [],
};

export default config;
