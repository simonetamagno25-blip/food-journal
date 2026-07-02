// Single-place share package: pass one place (visits, dishes, tags) to a
// friend as JSON or a formatted text message. Local ids are stripped so the
// receiver can merge it as a new place.
import { Dish, Place, Visit } from './types';

export interface PlacePackage {
  kind: 'fj-place';
  version: 1;
  place: {
    name: string;
    category: string;
    address: string | null;
    city: string | null;
    notes: string | null;
  };
  visits: {
    date: string;
    rating: number;
    spend: number | null;
    notes: string | null;
  }[];
  dishes: {
    name: string;
    price: number | null;
    rating: number | null;
    notes: string | null;
  }[];
  tags: string[];
}

export function buildPlacePackage(
  place: Place,
  visits: Visit[],
  dishes: Dish[],
  tags: string[]
): PlacePackage {
  return {
    kind: 'fj-place',
    version: 1,
    place: {
      name: place.name,
      category: place.category,
      address: place.address,
      city: place.city,
      notes: place.notes,
    },
    visits: visits.map((v) => ({
      date: v.date,
      rating: v.rating,
      spend: v.spend,
      notes: v.notes,
    })),
    dishes: dishes.map((d) => ({
      name: d.name,
      price: d.price,
      rating: d.rating,
      notes: d.notes,
    })),
    tags,
  };
}

export function parsePlacePackage(json: string): PlacePackage {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error('Invalid place package');
  }
  if (typeof data !== 'object' || data === null) {
    throw new Error('Invalid place package');
  }
  const p = data as Record<string, unknown>;
  if (
    p.kind !== 'fj-place' ||
    p.version !== 1 ||
    typeof p.place !== 'object' ||
    p.place === null ||
    !Array.isArray(p.visits) ||
    !Array.isArray(p.dishes) ||
    !Array.isArray(p.tags)
  ) {
    throw new Error('Invalid place package');
  }
  return p as unknown as PlacePackage;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/** Human-readable summary, ready for WhatsApp & co. */
export function placePackageToText(pkg: PlacePackage): string {
  const lines: string[] = [];
  const cityPart = pkg.place.city ? ` – ${pkg.place.city}` : '';
  lines.push(`📍 ${pkg.place.name} (${pkg.place.category})${cityPart}`);
  if (pkg.place.address) lines.push(`🗺️ ${pkg.place.address}`);

  if (pkg.visits.length > 0) {
    const avg = round1(
      pkg.visits.reduce((s, v) => s + v.rating, 0) / pkg.visits.length
    );
    lines.push(`⭐ ${avg}/10 (${pkg.visits.length} visite)`);
    const spends = pkg.visits.filter((v) => v.spend != null);
    if (spends.length > 0) {
      const avgSpend =
        Math.round(
          (spends.reduce((s, v) => s + (v.spend as number), 0) /
            spends.length) *
            100
        ) / 100;
      lines.push(`💶 Spesa media: ${avgSpend} €`);
    }
  }

  if (pkg.dishes.length > 0) {
    const dishText = pkg.dishes
      .map((d) => (d.rating != null ? `${d.name} (${d.rating})` : d.name))
      .join(', ');
    lines.push(`🍽️ ${dishText}`);
  }

  if (pkg.tags.length > 0) {
    lines.push(pkg.tags.map((t) => `#${t}`).join(' '));
  }
  if (pkg.place.notes) lines.push(`📝 ${pkg.place.notes}`);
  lines.push('— condiviso da Food Journal');
  return lines.join('\n');
}
