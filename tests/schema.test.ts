import { SCHEMA_SQL } from '../src/db/schema';

test('schema defines all four tables', () => {
  for (const t of ['places', 'visits', 'dishes', 'media']) {
    expect(SCHEMA_SQL).toMatch(new RegExp(`CREATE TABLE IF NOT EXISTS ${t}`));
  }
});

test('visits reference places', () => {
  expect(SCHEMA_SQL).toMatch(/FOREIGN KEY\s*\(place_id\)\s*REFERENCES places/);
});
