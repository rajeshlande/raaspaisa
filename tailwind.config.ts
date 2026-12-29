import type { Config } from "tailwindcss";

/**
 * Theme derived from the repository DESIGN.md (Calm Default) tokens.
 * Components reference these tokens — no raw hex in component files.
 */
const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: ["class"],
  theme: {
    extend: {
      // Flat keys mirror DESIGN.md `colors` exactly. Known gaps (semantic
      // positive/negative, chart palette) are NOT invented here — see README.
      colors: {
        primary: "#111827",
        "on-primary": "#FFFFFF",
        secondary: "#475569",
        "on-secondary": "#FFFFFF",
        muted: "#737373",
        tertiary: "#2563EB",
        "on-tertiary": "#FFFFFF",
        surface: "#FFFFFF",
        "on-surface": "#111827",
        "surface-muted": "#F2F4F6",
        background: "#F7F7F5",
        "border-subtle": "rgba(17, 24, 39, 0.08)",
        "field-border": "#6B7280",
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      borderRadius: {
        sm: "6px",
        md: "10px",
        lg: "16px",
        full: "9999px",
      },
      spacing: {
        xs: "4px",
        sm: "8px",
        md: "16px",
        lg: "24px",
        xl: "32px",
        "2xl": "48px",
      },
      letterSpacing: {
        caps: "0.04em",
      },
      transitionTimingFunction: {
        calm: "cubic-bezier(0.2, 0.8, 0.2, 1)",
      },
      transitionDuration: {
        enter: "220ms",
        exit: "140ms",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in": "fade-in 220ms cubic-bezier(0.2,0.8,0.2,1)",
      },
    },
  },
  plugins: [],
};

export default config;
