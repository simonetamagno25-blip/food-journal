// Categories are free-form strings so the user can add custom ones.
// Default categories live in src/domain/categories.ts.
export type Category = string;

export interface Place {
  id: number;
  name: string;
  category: Category;
  address: string | null;
  city: string | null;
  notes: string | null;
  createdAt: string;
  toTry: boolean;
  favorite: boolean;
  blacklisted: boolean;
  /** Per-place currency symbol; null means "use the app-wide currency". */
  currency: string | null;
}

/** How the meal was had: eaten in, delivered, or picked up. */
export type VisitKind = 'dinein' | 'delivery' | 'takeaway';

/** Selectable visit types, in display order. Maps to i18n keys of the same name. */
export const VISIT_KINDS: VisitKind[] = ['dinein', 'delivery', 'takeaway'];

export interface Visit {
  id: number;
  placeId: number;
  date: string;
  rating: number;
  spend: number | null;
  notes: string | null;
  /** Defaults to 'dinein' for older visits that predate this field. */
  kind?: VisitKind;
}

export interface Dish {
  id: number;
  placeId: number;
  visitId: number | null;
  name: string;
  price: number | null;
  rating: number | null;
  notes: string | null;
}

export type MediaKind = 'place_photo' | 'menu_photo' | 'menu_pdf' | 'dish_photo';

export interface Media {
  id: number;
  placeId: number | null;
  dishId: number | null;
  kind: MediaKind;
  path: string;
}

export type PlaceWithRating = Place & {
  avgRating: number | null;
  visitCount: number;
  avgSpend: number | null;
  totalSpend: number;
  tags: string[];
};

export interface PlaceFilter {
  search?: string;
  category?: Category;
  city?: string;
  minRating?: number;
  minPrice?: number;
  maxPrice?: number;
  toTry?: boolean;
  favorite?: boolean;
  blacklisted?: boolean;
  tag?: string;
}
