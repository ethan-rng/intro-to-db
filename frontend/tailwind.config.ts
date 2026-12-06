import type { Config } from "tailwindcss";

// Console-style tokens: cool neutrals, green actions and brand, square corners.
const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    borderRadius: { none: "0", DEFAULT: "0", full: "9999px" },
    extend: {
      fontFamily: {
        sans: ["'IBM Plex Sans'", "system-ui", "sans-serif"],
        mono: ["'IBM Plex Mono'", "ui-monospace", "monospace"],
        serif: ["'IBM Plex Serif'", "Georgia", "serif"],
      },
      colors: {
        canvas: "#F2F3F5",
        surface: "#FFFFFF",
        sunken: "#F7F8F9",
        line: { DEFAULT: "#DADDE2", soft: "#E8EAED", strong: "#B9BEC6" },
        ink: { DEFAULT: "#1D2125", muted: "#545B64", faint: "#858C96" },
        brand: { DEFAULT: "#22A354", dark: "#15803D", soft: "#EAF7EF" },
        action: { DEFAULT: "#0F7A3D", dark: "#0A5C2D", soft: "#E8F5EC" },
        ok: { DEFAULT: "#15803D", soft: "#EAF7EF" },
        warn: { DEFAULT: "#4B5563", soft: "#F1F2F4" },
        bad: { DEFAULT: "#C2272D", soft: "#FDECEC" },
      },
      fontSize: { "2xs": ["11px", "16px"] },
    },
  },
  plugins: [],
};

export default config;
