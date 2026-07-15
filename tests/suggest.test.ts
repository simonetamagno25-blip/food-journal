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
  const b = place('Meh', 6); // weight 6 -> covers r in [9, 15)
  expect(pickRandomPlace([a, b], () => 0.5)?.name).toBe('Top'); // r = 7.5
  expect(pickRandomPlace([a, b], () => 0.95)?.name).toBe('Meh'); // r = 14.25
});

test('blacklisted places are never suggested', () => {
  const bad = { ...place('MaiPiu', 10), blacklisted: true };
  const ok = place('Ok', 7);
  expect(pickRandomPlace([bad, ok], () => 0.01)?.name).toBe('Ok');
  expect(pickRandomPlace([bad], () => 0.5)).toBeNull();
});

test('places rated below 6 are never suggested', () => {
  const low = place('Low', 5.9);
  const ok = place('Ok', 6);
  expect(pickRandomPlace([low, ok], () => 0.01)?.name).toBe('Ok');
  expect(pickRandomPlace([low, ok], () => 0.99)?.name).toBe('Ok');
  expect(pickRandomPlace([low, place('Worse', 2)], () => 0.5)).toBeNull();
  const unrated = place('New', null);
  expect(pickRandomPlace([low, unrated], () => 0.5)?.name).toBe('New');
});

test('unrated place gets default weight 6', () => {
  const rated = place('Rated', 8); // covers [0, 8)
  const unrated = place('New', null); // covers [8, 14)
  expect(pickRandomPlace([rated, unrated], () => 0.7)?.name).toBe('New'); // r = 9.8
  expect(pickRandomPlace([rated, unrated], () => 0.5)?.name).toBe('Rated'); // r = 7
});
