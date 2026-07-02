import { pickRandomPlace } from '../src/domain/suggest';
import { PlaceWithRating } from '../src/domain/types';

function place(name: string, avgRating: number | null): PlaceWithRating {
  return {
    id: name.length, name, category: 'Bar', address: null, city: null,
    notes: null, createdAt: '2026-01-01', toTry: false, favorite: false,
    blacklisted: false, tags: [],
    avgRating, visitCount: avgRating == null ? 0 : 1, avgSpend: null, totalSpend: 0,
  };
}

test('empty list returns null', () => {
  expect(pickRandomPlace([], () => 0.5)).toBeNull();
});

test('single place is always picked', () => {
  const p = place('Solo', 9);
  expect(pickRandomPlace([p], () => 0.99)?.name).toBe('Solo');
});

test('weighting favors higher ratings deterministically', () => {
  const a = place('Top', 9); // weight 9 -> covers r in [0, 9)
  const b = place('Meh', 1); // weight 1 -> covers r in [9, 10)
  expect(pickRandomPlace([a, b], () => 0.5)?.name).toBe('Top'); // r = 5
  expect(pickRandomPlace([a, b], () => 0.95)?.name).toBe('Meh'); // r = 9.5
});

test('blacklisted places are never suggested', () => {
  const bad = { ...place('MaiPiu', 10), blacklisted: true };
  const ok = place('Ok', 1);
  expect(pickRandomPlace([bad, ok], () => 0.01)?.name).toBe('Ok');
  expect(pickRandomPlace([bad], () => 0.5)).toBeNull();
});

test('unrated place gets default weight 6', () => {
  const rated = place('Rated', 4); // covers [0, 4)
  const unrated = place('New', null); // covers [4, 10)
  expect(pickRandomPlace([rated, unrated], () => 0.5)?.name).toBe('New'); // r = 5
  expect(pickRandomPlace([rated, unrated], () => 0.3)?.name).toBe('Rated'); // r = 3
});
