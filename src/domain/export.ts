import { Dish, Media, Place, Visit } from './types';

export interface Backup {
  version: 1;
  places: Place[];
  visits: Visit[];
  dishes: Dish[];
  media: Media[];
}

export function toJson(b: Backup): string {
  return JSON.stringify(b, null, 2);
}

function csvField(value: string | number | null): string {
  if (value == null) return '';
  const s = String(value);
  if (/[",\n]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

const CSV_HEADER = [
  'place_name',
  'category',
  'city',
  'date',
  'rating',
  'spend',
  'avg_price',
  'notes',
];

export function toCsv(b: Backup): string {
  const placeById = new Map<number, Place>();
  for (const p of b.places) placeById.set(p.id, p);

  const lines: string[] = [CSV_HEADER.join(',')];
  for (const v of b.visits) {
    const p = placeById.get(v.placeId);
    lines.push(
      [
        csvField(p ? p.name : ''),
        csvField(p ? p.category : ''),
        csvField(p ? p.city : ''),
        csvField(v.date),
        csvField(v.rating),
        csvField(v.spend),
        csvField(p ? p.avgPrice : ''),
        csvField(v.notes),
      ].join(',')
    );
  }
  return lines.join('\n');
}
