/**
 * Chart colors. The only place chart literals appear: each value is a
 * DESIGN.md token (Calm Default). recharts needs raw values, so they are
 * mirrored here from the @theme block in src/index.css instead of being typed per chart.
 */
export const chartColors = {
  primary: "#111827", // colors.primary — main series
  muted: "#737373", // colors.muted — comparison series
  grid: "rgba(17, 24, 39, 0.08)", // colors.border-subtle
  axis: "#475569", // colors.secondary — axis labels
} as const;
