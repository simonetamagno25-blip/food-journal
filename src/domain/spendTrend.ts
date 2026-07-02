// Price-inflation stats: how average spend per visit changed over the years.
import { Place, Visit } from './types';

export interface SpendTrendPoint {
  year: string;
  avgSpend: number;
  visitCount: number;
}

export function computeSpendTrend(
  visits: Visit[],
  places: Place[],
  category?: string
): SpendTrendPoint[] {
  const categoryById = new Map(places.map((p) => [p.id, p.category]));
  const byYear = new Map<string, { total: number; count: number }>();

  for (const v of visits) {
    if (v.spend == null) continue;
    if (category && categoryById.get(v.placeId) !== category) continue;
    const year = v.date.slice(0, 4);
    const acc = byYear.get(year) ?? { total: 0, count: 0 };
    acc.total += v.spend;
    acc.count += 1;
    byYear.set(year, acc);
  }

  return [...byYear.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([year, { total, count }]) => ({
      year,
      avgSpend: Math.round((total / count) * 100) / 100,
      visitCount: count,
    }));
}
