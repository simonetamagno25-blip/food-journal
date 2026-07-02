import { Dish, Media, Place, Visit } from './types';

export interface PlaceTagsEntry {
  placeId: number;
  tags: string[];
}

export interface Backup {
  version: 1;
  places: Place[];
  visits: Visit[];
  dishes: Dish[];
  media: Media[];
  placeTags: PlaceTagsEntry[];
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
  'favorite',
  'to_try',
  'date',
  'rating',
  'spend',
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
        csvField(p ? (p.favorite ? 1 : 0) : ''),
        csvField(p ? (p.toTry ? 1 : 0) : ''),
        csvField(v.date),
        csvField(v.rating),
        csvField(v.spend),
        csvField(v.notes),
      ].join(',')
    );
  }
  return lines.join('\n');
}
