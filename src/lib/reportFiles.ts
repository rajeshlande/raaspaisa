import type { Cell, ColKind, ReportDoc, ReportTable } from './reports';
import { embedPdfFonts, PDF_FONT } from './pdfFonts';
import { workbook, type SheetData } from './xlsx';
import { readDefaultCurrency } from './currency';

// Exports the view on screen. The PDF library is loaded only when it is needed.

const money2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * Text for a cell in the PDF. Money is written with the currency code (for example "INR 1,500.00"), not a symbol,
 * because the embedded font only has the rupee sign. Exports always use the Settings default currency.
 */
export function pdfText(kind: ColKind, value: Cell, currency: string = readDefaultCurrency()): string {
  if (typeof value === 'string') return value;
  if (kind === 'money') return `${value < 0 ? '-' : ''}${currency} ${money2.format(Math.abs(value))}`;
  if (kind === 'pct') return `${(value * 100).toFixed(1)}%`;
  return String(value);
}

function kpiText(kpi: ReportDoc['kpis'][number]): string {
  return pdfText(kpi.kind === 'pct' ? 'pct' : kpi.kind === 'money' ? 'money' : 'num', kpi.value);
}

function csvField(value: Cell): string {
  const s = typeof value === 'number' ? String(Number.isInteger(value) ? value : Number(value.toFixed(4))) : value;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function csvText(doc: ReportDoc): string {
  const lines: string[] = [];
  lines.push(csvField(doc.title), csvField(doc.subtitle), '');
  for (const k of doc.kpis) lines.push([csvField(k.label), csvField(k.kind === 'money' ? k.value.toFixed(2) : k.kind === 'pct' ? `${(k.value * 100).toFixed(1)}%` : String(k.value))].join(','));
  for (const table of doc.tables) {
    lines.push('', csvField(table.name));
    lines.push(table.headers.map(csvField).join(','));
    for (const row of table.rows) {
      lines.push(row.map((cell) => csvField(cell)).join(','));
    }
  }
  // A byte order mark makes Excel read UTF-8 (for example the ₹ sign and names with accents).
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

export function xlsxBytes(doc: ReportDoc, now: Date = new Date()): Uint8Array {
  const summaryRows: Cell[][] = [[doc.title], [doc.subtitle], [], ['Measure', 'Value'], ...doc.kpis.map((k) => [k.label, k.value] as Cell[])];
  const summary: SheetData = {
    name: 'Summary',
    rows: summaryRows,
    kinds: ['text', 'num'],
    cellKinds: summaryRows.map((_, r) => (r >= 4 ? ['text', doc.kpis[r - 4].kind] : [])) as ColKind[][],
    widths: [34, 20],
  };
  const sheets: SheetData[] = [summary];
  for (const table of doc.tables) sheets.push(tableSheet(table));
  return workbook(sheets, now);
}

function tableSheet(table: ReportTable): SheetData {
  const rows: Cell[][] = [table.headers, ...table.rows];
  return {
    name: table.name,
    rows,
    kinds: table.kinds,
    boldRow: table.totalRow ? rows.length - 1 : undefined,
    widths: table.headers.map((h, i) => (table.kinds[i] === 'text' ? 28 : 18) + (h.length > 14 ? 4 : 0)),
  };
}

const INK: [number, number, number] = [17, 24, 39];
const MUTED: [number, number, number] = [107, 114, 128];
const LINE: [number, number, number] = [229, 231, 235];
const TINT: [number, number, number] = [249, 250, 251];
const ACCENT: [number, number, number] = [37, 99, 235];

export async function pdfBlob(doc: ReportDoc, generatedAt: Date = new Date()): Promise<Blob> {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  await embedPdfFonts(pdf);
  const pageWidth = pdf.internal.pageSize.getWidth();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  // Header band.
  pdf.setFillColor(...INK);
  pdf.rect(0, 0, pageWidth, 30, 'F');
  pdf.setFillColor(...ACCENT);
  pdf.rect(0, 30, pageWidth, 1.2, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFont(PDF_FONT, 'normal');
  pdf.setFontSize(9);
  pdf.text('RAAS PAISA', margin, 9);
  pdf.setFont(PDF_FONT, 'bold');
  pdf.setFontSize(20);
  pdf.text(doc.title, margin, 19);
  pdf.setFont(PDF_FONT, 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor(209, 213, 219);
  pdf.text(doc.subtitle, margin, 25.5, { maxWidth: contentWidth });

  let y = 40;

  // KPI tiles, up to four in a row.
  const kpis = doc.kpis.slice(0, 4);
  if (kpis.length > 0) {
    const gap = 4;
    const tileWidth = (contentWidth - gap * (kpis.length - 1)) / kpis.length;
    kpis.forEach((k, i) => {
      const x = margin + i * (tileWidth + gap);
      pdf.setFillColor(...TINT);
      pdf.setDrawColor(...LINE);
      pdf.roundedRect(x, y, tileWidth, 20, 2, 2, 'FD');
      pdf.setTextColor(...MUTED);
      pdf.setFont(PDF_FONT, 'normal');
      pdf.setFontSize(8);
      pdf.text(k.label, x + 4, y + 7);
      pdf.setTextColor(...(k.kind === 'money' && k.value < 0 ? ([185, 28, 28] as [number, number, number]) : INK));
      pdf.setFont(PDF_FONT, 'bold');
      pdf.setFontSize(12);
      pdf.text(kpiText(k), x + 4, y + 15.5, { maxWidth: tileWidth - 8 });
    });
    y += 28;
  }

  for (const table of doc.tables) {
    if (doc.tables.length > 1) {
      pdf.setTextColor(...INK);
      pdf.setFont(PDF_FONT, 'bold');
      pdf.setFontSize(11);
      pdf.text(table.name, margin, y + 4);
      y += 7;
    }
    const alignRight = table.kinds.map((k) => k !== 'text');
    const totalIndex = table.totalRow ? table.rows.length - 1 : -1;
    autoTable(pdf, {
      startY: y,
      margin: { left: margin, right: margin, bottom: 16 },
      head: [table.headers],
      body: table.rows.map((row) => row.map((cell, i) => pdfText(table.kinds[i] ?? 'text', cell))),
      theme: 'plain',
      styles: { fontSize: 9, cellPadding: 2.8, textColor: INK, lineColor: LINE, lineWidth: 0.1, font: PDF_FONT },
      headStyles: { fillColor: INK, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
      alternateRowStyles: { fillColor: TINT },
      columnStyles: Object.fromEntries(table.headers.map((_, i) => [i, { halign: alignRight[i] ? 'right' : 'left' }])),
      didParseCell: (data) => {
        if (data.section === 'body' && data.row.index === totalIndex) {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.fillColor = [243, 244, 246];
        }
      },
    });
    // autoTable stores where the table ended.
    const last = (pdf as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable;
    y = (last?.finalY ?? y) + 10;
  }

  // Footer on every page.
  const pages = pdf.getNumberOfPages();
  const stamp = generatedAt.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  for (let p = 1; p <= pages; p++) {
    pdf.setPage(p);
    const h = pdf.internal.pageSize.getHeight();
    pdf.setDrawColor(...LINE);
    pdf.line(margin, h - 12, pageWidth - margin, h - 12);
    pdf.setFont(PDF_FONT, 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(...MUTED);
    pdf.text(`Generated ${stamp}`, margin, h - 7);
    pdf.text(`Page ${p} of ${pages}`, pageWidth - margin, h - 7, { align: 'right' });
  }

  return pdf.output('blob');
}

export function download(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
