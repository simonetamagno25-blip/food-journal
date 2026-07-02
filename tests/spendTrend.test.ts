import { computeSpendTrend } from '../src/domain/spendTrend';
import { Place, Visit } from '../src/domain/types';

function place(id: number, category: string): Place {
  return {
    id, name: `P${id}`, category, address: null, city: null, notes: null,
    createdAt: '2024-01-01', toTry: false, favorite: false, blacklisted: false,
  };
}
function visit(placeId: number, date: string, spend: number | null): Visit {
  return { id: Math.random(), placeId, date, rating: 8, spend, notes: null };
}

const places = [place(1, 'Pizzeria'), place(2, 'Ristorante')];

test('averages spend per year', () => {
  const visits = [
    visit(1, '2024-03-01', 10),
    visit(1, '2024-06-01', 20),
    visit(1, '2026-03-01', 30),
  ];
  const trend = computeSpendTrend(visits, places);
  expect(trend).toEqual([
    { year: '2024', avgSpend: 15, visitCount: 2 },
    { year: '2026', avgSpend: 30, visitCount: 1 },
  ]);
});

test('filters by category', () => {
  const visits = [
    visit(1, '2024-03-01', 10), // Pizzeria
    visit(2, '2024-03-02', 100), // Ristorante
  ];
  const trend = computeSpendTrend(visits, places, 'Pizzeria');
  expect(trend).toEqual([{ year: '2024', avgSpend: 10, visitCount: 1 }]);
});

test('ignores visits without spend', () => {
  const visits = [visit(1, '2024-03-01', null), visit(1, '2024-04-01', 12)];
  const trend = computeSpendTrend(visits, places);
  expect(trend).toEqual([{ year: '2024', avgSpend: 12, visitCount: 1 }]);
});

test('empty input gives empty trend', () => {
  expect(computeSpendTrend([], places)).toEqual([]);
});
