import { computeStats } from '../src/domain/stats';

test('computes favorites and averages', () => {
  const places: any = [
    { id: 1, name: 'A', avgRating: 9, visitCount: 2 },
    { id: 2, name: 'B', avgRating: 5, visitCount: 1 },
    { id: 3, name: 'C', avgRating: null, visitCount: 0 },
  ];
  const dishes: any = [
    { id: 1, name: 'Carbonara', rating: 10 },
    { id: 2, name: 'Cola', rating: 4 },
  ];
  const s = computeStats(places, dishes, 120);
  expect(s.totalPlaces).toBe(3);
  expect(s.overallAvgRating).toBe(7);
  expect(s.favoritePlace?.name).toBe('A');
  expect(s.favoriteDish?.name).toBe('Carbonara');
  expect(s.totalSpend).toBe(120);
});

test('handles empty data', () => {
  const s = computeStats([], [], 0);
  expect(s).toEqual({
    totalPlaces: 0,
    overallAvgRating: null,
    favoritePlace: null,
    favoriteDish: null,
    totalSpend: 0,
  });
});
