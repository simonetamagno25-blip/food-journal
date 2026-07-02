// Personal gamification: medals computed from the user's own data.
import { Dish, Place, Visit } from './types';

export type BadgeId =
  | 'explorer'
  | 'regular'
  | 'pizzaLover'
  | 'critic'
  | 'globetrotter'
  | 'gourmet';

export interface Badge {
  id: BadgeId;
  /** Current progress value (best achieved, e.g. max first-visits in a month). */
  count: number;
  target: number;
  earned: boolean;
}

function badge(id: BadgeId, count: number, target: number): Badge {
  return { id, count, target, earned: count >= target };
}

export function computeBadges(
  places: Place[],
  visits: Visit[],
  dishes: Dish[]
): Badge[] {
  const placeById = new Map(places.map((p) => [p.id, p]));

  // Explorer: most "first visits to a new place" within a single month.
  const firstVisit = new Map<number, string>();
  for (const v of visits) {
    const cur = firstVisit.get(v.placeId);
    if (!cur || v.date < cur) firstVisit.set(v.placeId, v.date);
  }
  const firstsByMonth = new Map<string, number>();
  for (const date of firstVisit.values()) {
    const month = date.slice(0, 7);
    firstsByMonth.set(month, (firstsByMonth.get(month) ?? 0) + 1);
  }
  const explorer = Math.max(0, ...firstsByMonth.values());

  // Regular: most visits to a single place.
  const visitsByPlace = new Map<number, number>();
  for (const v of visits) {
    visitsByPlace.set(v.placeId, (visitsByPlace.get(v.placeId) ?? 0) + 1);
  }
  const regular = Math.max(0, ...visitsByPlace.values());

  // Pizza lover: distinct pizzerias visited at least once.
  const visitedPlaceIds = new Set(visits.map((v) => v.placeId));
  let pizzaLover = 0;
  const cities = new Set<string>();
  for (const id of visitedPlaceIds) {
    const p = placeById.get(id);
    if (!p) continue;
    if (p.category.toLowerCase() === 'pizzeria') pizzaLover += 1;
    if (p.city) cities.add(p.city);
  }

  const gourmet = dishes.filter((d) => d.rating != null).length;

  return [
    badge('explorer', explorer, 10),
    badge('regular', regular, 5),
    badge('pizzaLover', pizzaLover, 20),
    badge('critic', visits.length, 50),
    badge('globetrotter', cities.size, 5),
    badge('gourmet', gourmet, 30),
  ];
}
