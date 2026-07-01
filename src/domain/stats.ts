import { Dish, PlaceWithRating } from './types';

export interface DashboardStats {
  totalPlaces: number;
  overallAvgRating: number | null;
  favoritePlace: { id: number; name: string; avgRating: number } | null;
  favoriteDish: { id: number; name: string; rating: number } | null;
  totalSpend: number;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function computeStats(
  places: PlaceWithRating[],
  dishes: Dish[],
  totalSpend: number
): DashboardStats {
  const rated = places.filter((p) => p.avgRating != null);

  const overallAvgRating =
    rated.length > 0
      ? round1(
          rated.reduce((sum, p) => sum + (p.avgRating as number), 0) /
            rated.length
        )
      : null;

  let favoritePlace: DashboardStats['favoritePlace'] = null;
  for (const p of rated) {
    const r = p.avgRating as number;
    if (!favoritePlace || r > favoritePlace.avgRating) {
      favoritePlace = { id: p.id, name: p.name, avgRating: r };
    }
  }

  let favoriteDish: DashboardStats['favoriteDish'] = null;
  for (const d of dishes) {
    if (d.rating == null) continue;
    if (!favoriteDish || d.rating > favoriteDish.rating) {
      favoriteDish = { id: d.id, name: d.name, rating: d.rating };
    }
  }

  return {
    totalPlaces: places.length,
    overallAvgRating,
    favoritePlace,
    favoriteDish,
    totalSpend,
  };
}
