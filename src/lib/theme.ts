import { useTheme } from "@/hooks/theme";

/**
 * Chart colors for recharts, which needs literal values (not CSS variables).
 * Each palette mirrors the matching DESIGN.md tokens for its theme. The dark
 * palette is the proposed set from src/index.css and needs design approval.
 */
const palettes = {
  light: {
    primary: "#111827", // primary: main series
    muted: "#737373", // muted: comparison series
    grid: "rgba(17, 24, 39, 0.08)", // border-subtle
    axis: "#475569", // secondary: axis labels
  },
  dark: {
    primary: "#f3f4f6",
    muted: "#9ca3af",
    grid: "rgba(243, 244, 246, 0.08)",
    axis: "#a9b4c2",
  },
} as const;

export function useChartColors() {
  const { resolved } = useTheme();
  return palettes[resolved];
}
