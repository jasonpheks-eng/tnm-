import { TransactionRecord } from '../types';
import { formatKwacha } from './format';

function escapePdfText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

/**
 * Generates a valid standalone PDF 1.4 binary receipt and triggers browser download.
 */
export function downloadTransactionReceiptPdf(tx: TransactionRecord): void {
  const lines: { text: string; size: number; bold?: boolean; y: number }[] = [
    { text: 'MOBIWALLET MALAWI - DEMO TRANSACTION RECEIPT', size: 14, bold: true, y: 760 },
    { text: 'Simulated Demo Environment (Not Real Legal Tender)', size: 9, y: 742 },
    { text: '------------------------------------------------------------------', size: 10, y: 726 },
    { text: `Reference:       ${tx.ref}`, size: 11, bold: true, y: 704 },
    { text: `Status:          ${tx.status.toUpperCase()} (DEMO)`, size: 11, y: 684 },
    { text: `Category:        ${tx.categoryLabel}`, size: 11, y: 664 },
    { text: `Title:           ${tx.title}`, size: 11, y: 644 },
    { text: `Details:         ${tx.subtitle}`, size: 10, y: 624 },
    { text: `Amount:          ${tx.direction === 'credit' ? '+' : ''}${formatKwacha(tx.amount)}`, size: 13, bold: true, y: 598 },
    { text: `Charge / Fee:    ${formatKwacha(tx.fee)}`, size: 11, y: 578 },
    { text: `Total:           ${formatKwacha(tx.amount + tx.fee)}`, size: 11, bold: true, y: 558 },
    { text: `Counterparty:    ${tx.recipient || 'N/A'}`, size: 11, y: 538 },
    { text: `Date & Time:     ${tx.timestamp}`, size: 11, y: 518 },
  ];

  if (tx.token) {
    lines.push({ text: `Token / Code:    ${tx.token}`, size: 12, bold: true, y: 494 });
  }

  lines.push(
    { text: '------------------------------------------------------------------', size: 10, y: 468 },
    { text: 'MobiWallet Malawi Demo Platform | +265 | Currency: MWK', size: 9, y: 448 }
  );

  const streamOps = lines
    .map((l) => {
      const font = l.bold ? '/F2' : '/F1';
      return `BT ${font} ${l.size} Tf 50 ${l.y} Td (${escapePdfText(l.text)}) Tj ET`;
    })
    .join('\n');

  const objects: string[] = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >> endobj',
    `4 0 obj << /Length ${streamOps.length} >> stream\n${streamOps}\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    '6 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj + '\n';
  }
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  const blob = new Blob([pdf], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `MobiWallet_Receipt_${tx.ref}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
