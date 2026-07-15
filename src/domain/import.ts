import { Backup } from './export';

export function parseBackup(json: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error('Invalid backup');
  }
  if (typeof data !== 'object' || data === null) {
    throw new Error('Invalid backup');
  }
  const b = data as Record<string, unknown>;
  if (b.version !== 1) throw new Error('Invalid backup');
  if (
    !Array.isArray(b.places) ||
    !Array.isArray(b.visits) ||
    !Array.isArray(b.dishes) ||
    !Array.isArray(b.media)
  ) {
    throw new Error('Invalid backup');
  }
  return {
    version: 1,
    // Older backups predate the flags; default them to false.
    places: (b.places as Record<string, unknown>[]).map((p) => ({
      ...(p as unknown as Backup['places'][number]),
      toTry: p.toTry === true,
      favorite: p.favorite === true,
      blacklisted: p.blacklisted === true,
    })),
    visits: b.visits as Backup['visits'],
    dishes: b.dishes as Backup['dishes'],
    media: b.media as Backup['media'],
    // Older backups predate tags; default to none.
    placeTags: Array.isArray(b.placeTags)
      ? (b.placeTags as Backup['placeTags'])
      : [],
  };
}
