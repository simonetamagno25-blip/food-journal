import { toJson, toCsv } from '../src/domain/export';

const b: any = {
  version: 1,
  places: [
    {
      id: 1,
      name: 'Da,Mario',
      category: 'Pizzeria',
      address: null,
      city: 'Roma',
      avgPrice: 15,
      notes: null,
      createdAt: '2026-01-01',
    },
  ],
  visits: [{ id: 1, placeId: 1, date: '2026-01-02', rating: 8, spend: 30, notes: null }],
  dishes: [],
  media: [],
};

test('json round-trips shape', () => {
  expect(JSON.parse(toJson(b)).places[0].name).toBe('Da,Mario');
});

test('csv has header and escapes commas', () => {
  const csv = toCsv(b);
  expect(csv.split('\n')[0]).toMatch(/place_name,category/);
  expect(csv).toMatch(/"Da,Mario"/);
});
