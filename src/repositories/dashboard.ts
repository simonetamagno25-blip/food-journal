import { getDb } from '../db/database';
import { Dish, PlaceWithRating } from '../domain/types';

export type Period = 'all' | 'day' | 'week' | 'month' | 'year';

/** YYYY-MM-DD in the device's local timezone (visit dates are local dates). */
export function localYMD(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Inclusive lower-bound date (YYYY-MM-DD) for a period, or null for "all". */
export function periodThreshold(period: Period, now = new Date()): string | null {
  const [y, m, d] = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ];
  switch (period) {
    case 'day':
      return `${y}-${m}-${d}`;
    case 'week': {
      const past = new Date(now);
      past.setDate(now.getDate() - 6);
      return localYMD(past);
    }
    case 'month':
      return `${y}-${m}-01`;
    case 'year':
      return `${y}-01-01`;
    case 'all':
    default:
      return null;
  }
}

export interface DashboardData {
  places: PlaceWithRating[];
  dishes: Dish[];
  totalSpend: number;
}

/** Places (with in-period avg rating), dishes and total spend for the given period. */
export async function getDashboardData(period: Period): Promise<DashboardData> {
  const db = getDb();
  const threshold = periodThreshold(period);
  const visitWhere = threshold ? `AND v.date >= ?` : '';
  const placeParams = threshold ? [threshold] : [];

  // Places that have at least one visit in the period, with their in-period stats.
  const placeRows = await db.getAllAsync<any>(
    `SELECT p.id, p.name, p.category, p.address, p.city, p.notes, p.created_at,
            p.to_try, p.favorite, p.blacklisted,
            AVG(v.rating) AS avgRating, COUNT(v.id) AS visitCount,
            AVG(v.spend) AS avgSpend, SUM(v.spend) AS totalSpend
     FROM places p
     JOIN visits v ON v.place_id = p.id ${visitWhere ? 'AND v.date >= ?' : ''}
     GROUP BY p.id
     HAVING visitCount > 0`,
    placeParams
  );

  const places: PlaceWithRating[] = placeRows.map((r) => ({
    id: r.id,
    name: r.name,
    category: r.category,
    address: r.address,
    city: r.city,
    notes: r.notes,
    createdAt: r.created_at,
    toTry: r.to_try === 1,
    favorite: r.favorite === 1,
    blacklisted: r.blacklisted === 1,
    tags: [],
    avgRating: r.avgRating != null ? Math.round(r.avgRating * 10) / 10 : null,
    visitCount: r.visitCount,
    avgSpend: r.avgSpend != null ? Math.round(r.avgSpend * 100) / 100 : null,
    totalSpend: r.totalSpend ?? 0,
  }));

  const spendRow = await db.getFirstAsync<{ total: number | null }>(
    `SELECT SUM(v.spend) AS total FROM visits v ${threshold ? 'WHERE v.date >= ?' : ''}`,
    threshold ? [threshold] : []
  );
  const totalSpend = spendRow?.total ?? 0;

  // Favorite dish is all-time (dishes are not timestamped).
  const dishRows = await db.getAllAsync<any>(
    `SELECT id, place_id, visit_id, name, price, rating, notes FROM dishes`
  );
  const dishes: Dish[] = dishRows.map((r) => ({
    id: r.id,
    placeId: r.place_id,
    visitId: r.visit_id,
    name: r.name,
    price: r.price,
    rating: r.rating,
    notes: r.notes,
  }));

  return { places, dishes, totalSpend };
}
