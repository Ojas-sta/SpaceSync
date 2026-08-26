import type { Config } from "tailwindcss";

/**
 * SpaceSync — Apple Pitch Black Glassmorphism design tokens.
 * Mirrors the CSS custom properties in app/globals.css (BENCHMARK_SPEC §3).
 */
const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        pitch: {
          black: "#000000",
          void: "#030303"
        },
        glass: {
          fill: "rgba(255, 255, 255, 0.04)",
          "fill-strong": "rgba(255, 255, 255, 0.07)",
          hairline: "rgba(255, 255, 255, 0.09)",
          "hairline-strong": "rgba(255, 255, 255, 0.16)"
        },
        cyanhalo: "rgba(6, 182, 212, 0.08)",
        violethalo: "rgba(139, 92, 246, 0.07)",
        ink: {
          primary: "rgba(255, 255, 255, 0.96)",
          secondary: "rgba(255, 255, 255, 0.64)",
          tertiary: "rgba(255, 255, 255, 0.42)"
        }
      },
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "SF Pro Display",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif"
        ],
        mono: ["SF Mono", "ui-monospace", "Menlo", "Monaco", "monospace"]
      },
      boxShadow: {
        "glow-cyan": "0 0 20px rgba(6, 182, 212, 0.35), 0 0 60px rgba(6, 182, 212, 0.12)",
        "glow-cyan-lg":
          "0 0 32px rgba(6, 182, 212, 0.5), 0 0 90px rgba(6, 182, 212, 0.2)",
        "glow-emerald":
          "0 0 20px rgba(16, 185, 129, 0.35), 0 0 60px rgba(16, 185, 129, 0.12)",
        glass:
          "inset 0 1px 0 rgba(255, 255, 255, 0.12), inset 0 -1px 0 rgba(255, 255, 255, 0.04), 0 8px 32px rgba(0, 0, 0, 0.6)",
        "glass-hover":
          "inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 16px 48px rgba(0, 0, 0, 0.65), 0 0 20px rgba(6, 182, 212, 0.35)"
      },
      transitionTimingFunction: {
        spring: "cubic-bezier(0.16, 1, 0.3, 1)"
      },
      transitionDuration: {
        fast: "180ms",
        base: "320ms",
        slow: "600ms"
      },
      borderRadius: {
        glass: "24px"
      },
      keyframes: {
        "shimmer-slide": {
          "0%": { backgroundPosition: "220% 0" },
          "100%": { backgroundPosition: "-220% 0" }
        },
        "pulse-dot": {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.55", transform: "scale(0.82)" }
        },
        "scanline-y": {
          "0%": { top: "8%", opacity: "0" },
          "12%": { opacity: "1" },
          "88%": { opacity: "1" },
          "100%": { top: "90%", opacity: "0" }
        },
        "float-slow": {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" }
        },
        "fade-rise-in": {
          from: { opacity: "0", transform: "translateY(14px)" },
          to: { opacity: "1", transform: "translateY(0)" }
        }
      },
      animation: {
        "shimmer-slide": "shimmer-slide 3.2s linear infinite",
        "pulse-dot": "pulse-dot 1.8s ease-in-out infinite",
        "scanline-y": "scanline-y 2.6s cubic-bezier(0.16, 1, 0.3, 1) infinite",
        "float-slow": "float-slow 6s ease-in-out infinite",
        "fade-rise-in": "fade-rise-in 600ms cubic-bezier(0.16, 1, 0.3, 1) both"
      }
    }
  },
  plugins: []
};
export default config;
