import { parseBackup } from '../src/domain/import';
import { toJson } from '../src/domain/export';

const b: any = { version: 1, places: [], visits: [], dishes: [], media: [] };

test('parses valid backup', () => {
  expect(parseBackup(toJson(b)).version).toBe(1);
});

test('rejects bad json', () => {
  expect(() => parseBackup('{"nope":true}')).toThrow('Invalid backup');
});
