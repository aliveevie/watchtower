import type {Config} from "tailwindcss"

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        bg: "#0a0a0b",
        panel: "#121215",
        border: "#1f1f23",
        muted: "#6b7280",
        ink: "#e5e7eb",
        dim: "#9ca3af",
        ok: "#10b981",
        warn: "#f59e0b",
        degraded: "#ef4444",
        frozen: "#a855f7",
        accent: "#22d3ee",
      },
      fontFamily: {
        mono: ["'JetBrains Mono'", "'SF Mono'", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
} satisfies Config
