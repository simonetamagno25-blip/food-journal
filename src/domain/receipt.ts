// Offline receipt parsing: extract the paid total from OCR'd receipt text.

// Order matters: more specific keywords first, generic fallbacks last.
const TOTAL_KEYWORDS = [
  /TOTALE\s+COMPLESSIVO/i,
  /TOTALE/i,
  /\bTOT\b\.?/i,
  /IMPORTO/i,
];

// "1.234,56" (Italian) | "45,50" | "32.00" | "20"
const AMOUNT_RE = /\d{1,3}(?:\.\d{3})*,\d{2}|\d+(?:[.,]\d{1,2})?/g;

function parseAmount(s: string): number {
  if (s.includes(',')) {
    return parseFloat(s.replace(/\./g, '').replace(',', '.'));
  }
  return parseFloat(s);
}

function amountsIn(line: string): number[] {
  const matches = line.match(AMOUNT_RE) ?? [];
  return matches.map(parseAmount).filter((n) => Number.isFinite(n));
}

/**
 * Best-effort total extraction from receipt text (Italian receipts).
 * Prefers lines with a total keyword; falls back to the largest amount.
 */
export function extractReceiptTotal(text: string): number | null {
  const lines = text.split(/\r?\n/);

  for (const keyword of TOTAL_KEYWORDS) {
    for (const line of lines) {
      if (!keyword.test(line)) continue;
      const amounts = amountsIn(line);
      if (amounts.length > 0) return amounts[amounts.length - 1];
    }
  }

  const all = lines.flatMap(amountsIn);
  if (all.length === 0) return null;
  return Math.max(...all);
}
