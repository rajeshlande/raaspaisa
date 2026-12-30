import type { jsPDF } from 'jspdf';

// Hind (SIL Open Font License, see src/assets/fonts/OFL-Hind.txt) is subset to the characters the
// reports use, including the rupee sign (U+20B9). The built-in PDF fonts have no rupee sign.
// Vite inlines these as base64 strings. They load only when a PDF is exported.

export const PDF_FONT = 'Hind';

/** Adds Hind regular and bold to a jsPDF document. */
export async function embedPdfFonts(pdf: jsPDF): Promise<void> {
  const [{ default: regular }, { default: bold }] = await Promise.all([
    import('../assets/fonts/Hind-Regular-subset.ttf?inline'),
    import('../assets/fonts/Hind-Bold-subset.ttf?inline'),
  ]);
  pdf.addFileToVFS('Hind-Regular.ttf', base64Of(regular));
  pdf.addFont('Hind-Regular.ttf', PDF_FONT, 'normal');
  pdf.addFileToVFS('Hind-Bold.ttf', base64Of(bold));
  pdf.addFont('Hind-Bold.ttf', PDF_FONT, 'bold');
}

/** Vite returns a data URL for `?inline` imports. jsPDF wants the base64 part only. */
function base64Of(dataUrl: string): string {
  const comma = dataUrl.indexOf(',');
  return comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
}
