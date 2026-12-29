import { useMemo } from "react";
import { useTheme } from "@/hooks/theme";

/**
 * Chart colors for recharts, which needs literal values rather than CSS variables.
 * They are read from the live --ds-* tokens in src/index.css, so the charts follow
 * the theme and no hex value is repeated in code. The theme class is set
 * synchronously (see hooks/theme.tsx), so the values read here match `resolved`.
 */
function readPalette() {
  const style = getComputedStyle(document.documentElement);
  const token = (name: string) => style.getPropertyValue(name).trim();
  return {
    primary: token("--ds-primary"), // main series
    muted: token("--ds-muted"), // comparison series
    grid: token("--ds-border-subtle"),
    axis: token("--ds-secondary"), // axis labels
  };
}

export function useChartColors() {
  const { resolved } = useTheme();
  return useMemo(() => readPalette(), [resolved]);
}
