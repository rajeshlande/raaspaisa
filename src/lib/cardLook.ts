/** Colours a credit card can be drawn in. Only changes the look of the card. */
export const CARD_COLOURS = [
  { value: 'blue', label: 'Blue', from: 'rgba(55, 60, 245, 1)', to: 'rgba(234, 161, 15, 0.9)' },
  { value: 'navy', label: 'Navy', from: 'rgba(20, 30, 90, 1)', to: 'rgba(60, 90, 170, 0.9)' },
  { value: 'teal', label: 'Teal', from: 'rgba(16, 120, 140, 1)', to: 'rgba(52, 190, 160, 0.9)' },
  { value: 'green', label: 'Green', from: 'rgba(20, 110, 60, 1)', to: 'rgba(120, 200, 110, 0.9)' },
  { value: 'olive', label: 'Olive', from: 'rgba(90, 100, 30, 1)', to: 'rgba(170, 170, 80, 0.9)' },
  { value: 'yellow', label: 'Yellow', from: 'rgba(210, 160, 20, 1)', to: 'rgba(250, 220, 90, 0.9)' },
  { value: 'orange', label: 'Orange', from: 'rgba(220, 90, 20, 1)', to: 'rgba(250, 170, 60, 0.9)' },
  { value: 'red', label: 'Red', from: 'rgba(170, 20, 30, 1)', to: 'rgba(230, 70, 60, 0.9)' },
  { value: 'rose', label: 'Rose', from: 'rgba(190, 30, 75, 1)', to: 'rgba(245, 140, 60, 0.9)' },
  { value: 'pink', label: 'Pink', from: 'rgba(220, 90, 140, 1)', to: 'rgba(250, 170, 200, 0.9)' },
  { value: 'violet', label: 'Violet', from: 'rgba(100, 40, 200, 1)', to: 'rgba(225, 90, 170, 0.9)' },
  { value: 'purple', label: 'Purple', from: 'rgba(80, 20, 120, 1)', to: 'rgba(150, 70, 190, 0.9)' },
  { value: 'brown', label: 'Brown', from: 'rgba(90, 50, 30, 1)', to: 'rgba(160, 110, 70, 0.9)' },
  { value: 'graphite', label: 'Graphite', from: 'rgba(38, 42, 56, 1)', to: 'rgba(118, 128, 150, 0.9)' },
  { value: 'silver', label: 'Silver', from: 'rgba(140, 145, 155, 1)', to: 'rgba(215, 220, 228, 0.9)' },
] as const;

export type CardColour = (typeof CARD_COLOURS)[number]['value'];

/** The colour for a stored value, or the default blue when it is missing or unknown. */
export function cardColour(value: string | null | undefined) {
  return CARD_COLOURS.find((c) => c.value === value) ?? CARD_COLOURS[0];
}
