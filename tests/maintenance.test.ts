import { findOrphanFiles } from '../src/domain/maintenance';

test('files on disk not referenced by the db are orphans', () => {
  const disk = ['file:/m/a.jpg', 'file:/m/b.jpg', 'file:/m/c.pdf'];
  const referenced = ['file:/m/a.jpg'];
  expect(findOrphanFiles(disk, referenced)).toEqual([
    'file:/m/b.jpg',
    'file:/m/c.pdf',
  ]);
});

test('everything referenced means no orphans', () => {
  const disk = ['file:/m/a.jpg'];
  expect(findOrphanFiles(disk, ['file:/m/a.jpg'])).toEqual([]);
});
