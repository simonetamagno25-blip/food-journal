import { computeBadges } from '../src/domain/badges';
import { Dish, Place, Visit } from '../src/domain/types';

function place(id: number, category = 'Bar', city: string | null = null): Place {
  return {
    id, name: `P${id}`, category, address: null, city, notes: null,
    createdAt: '2024-01-01', toTry: false, favorite: false, blacklisted: false,
  };
}
function visit(placeId: number, date: string): Visit {
  return { id: Math.random(), placeId, date, rating: 8, spend: null, notes: null };
}
function dish(id: number, rating: number | null): Dish {
  return { id, placeId: 1, visitId: null, name: `D${id}`, price: null, rating, notes: null };
}

function byId(badges: ReturnType<typeof computeBadges>, id: string) {
  const b = badges.find((x) => x.id === id);
  if (!b) throw new Error(`badge ${id} missing`);
  return b;
}

test('all badges present with progress on empty data', () => {
  const badges = computeBadges([], [], []);
  const ids = badges.map((b) => b.id);
  expect(ids).toEqual(
    expect.arrayContaining([
      'explorer', 'regular', 'pizzaLover', 'critic', 'globetrotter', 'gourmet',
    ])
  );
  for (const b of badges) {
    expect(b.earned).toBe(false);
    expect(b.count).toBe(0);
    expect(b.target).toBeGreaterThan(0);
  }
});

test('regular: 5 visits to the same place earns the badge', () => {
  const p = [place(1)];
  const v = [1, 2, 3, 4, 5].map((d) => visit(1, `2026-06-0${d}`));
  const b = byId(computeBadges(p, v, []), 'regular');
  expect(b.earned).toBe(true);
  expect(b.count).toBe(5);
});

test('explorer: 10 first-visits in the same month earns it', () => {
  const p = Array.from({ length: 10 }, (_, i) => place(i + 1));
  const v = p.map((pl, i) =>
    visit(pl.id, `2026-06-${String(i + 1).padStart(2, '0')}`)
  );
  expect(byId(computeBadges(p, v, []), 'explorer').earned).toBe(true);
  // 9 in one month + 1 in another does not earn it
  const v2 = [...v.slice(0, 9), visit(10, '2026-07-01')];
  expect(byId(computeBadges(p, v2, []), 'explorer').earned).toBe(false);
});

test('pizzaLover counts distinct visited pizzerias', () => {
  const p = Array.from({ length: 20 }, (_, i) => place(i + 1, 'Pizzeria'));
  const v = p.map((pl) => visit(pl.id, '2026-06-01'));
  const b = byId(computeBadges(p, v, []), 'pizzaLover');
  expect(b.count).toBe(20);
  expect(b.earned).toBe(true);
});

test('critic counts total visits toward 50', () => {
  const p = [place(1)];
  const v = Array.from({ length: 49 }, () => visit(1, '2026-06-01'));
  const b = byId(computeBadges(p, v, []), 'critic');
  expect(b.count).toBe(49);
  expect(b.earned).toBe(false);
});

test('globetrotter counts distinct visited cities', () => {
  const p = [
    place(1, 'Bar', 'Roma'), place(2, 'Bar', 'Milano'), place(3, 'Bar', 'Torino'),
    place(4, 'Bar', 'Napoli'), place(5, 'Bar', 'Bari'), place(6, 'Bar', null),
  ];
  const v = p.map((pl) => visit(pl.id, '2026-06-01'));
  const b = byId(computeBadges(p, v, []), 'globetrotter');
  expect(b.count).toBe(5);
  expect(b.earned).toBe(true);
});

test('gourmet counts rated dishes toward 30', () => {
  const d = Array.from({ length: 30 }, (_, i) => dish(i + 1, 9));
  const unrated = dish(99, null);
  const b = byId(computeBadges([], [], [...d, unrated]), 'gourmet');
  expect(b.count).toBe(30);
  expect(b.earned).toBe(true);
});
