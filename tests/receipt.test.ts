import { extractReceiptTotal } from '../src/domain/receipt';

test('finds TOTALE with comma decimal', () => {
  expect(extractReceiptTotal('TOTALE 45,50')).toBe(45.5);
});

test('finds TOTALE with dot decimal and EURO word', () => {
  expect(extractReceiptTotal('TOTALE EURO 32.00')).toBe(32);
});

test('picks the TOTALE line, not item lines', () => {
  const text = [
    'PIZZERIA DA MARIO',
    'MARGHERITA 8,50',
    'BIRRA MEDIA 5,00',
    'COPERTO 2,00',
    'TOTALE COMPLESSIVO 15,50',
    'PAGAMENTO CONTANTE 20,00',
  ].join('\n');
  expect(extractReceiptTotal(text)).toBe(15.5);
});

test('handles TOT. abbreviation and euro sign', () => {
  expect(extractReceiptTotal('TOT. € 12,50')).toBe(12.5);
});

test('handles IMPORTO keyword', () => {
  expect(extractReceiptTotal('IMPORTO PAGATO 20,00')).toBe(20);
});

test('thousands separator is parsed', () => {
  expect(extractReceiptTotal('TOTALE 1.234,56')).toBe(1234.56);
});

test('falls back to the largest amount when no keyword', () => {
  expect(extractReceiptTotal('PIZZA 8,50\nBIRRA 5,00')).toBe(8.5);
});

test('returns null for text without numbers', () => {
  expect(extractReceiptTotal('GRAZIE E ARRIVEDERCI')).toBeNull();
});

test('returns null for empty text', () => {
  expect(extractReceiptTotal('')).toBeNull();
});
