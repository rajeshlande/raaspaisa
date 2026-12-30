/** Colours a credit card can be drawn in. Only changes the look of the card. */
export const CARD_COLOURS = [
  { value: 'blue', label: 'Blue', from: 'rgba(55, 60, 245, 1)', to: 'rgba(234, 161, 15, 0.9)' },
  { value: 'teal', label: 'Teal', from: 'rgba(16, 120, 140, 1)', to: 'rgba(52, 190, 160, 0.9)' },
  { value: 'violet', label: 'Violet', from: 'rgba(100, 40, 200, 1)', to: 'rgba(225, 90, 170, 0.9)' },
  { value: 'rose', label: 'Rose', from: 'rgba(190, 30, 75, 1)', to: 'rgba(245, 140, 60, 0.9)' },
  { value: 'graphite', label: 'Graphite', from: 'rgba(38, 42, 56, 1)', to: 'rgba(118, 128, 150, 0.9)' },
] as const;

export type CardColour = (typeof CARD_COLOURS)[number]['value'];

/** The colour for a stored value, or the default blue when it is missing or unknown. */
export function cardColour(value: string | null | undefined) {
  return CARD_COLOURS.find((c) => c.value === value) ?? CARD_COLOURS[0];
}
