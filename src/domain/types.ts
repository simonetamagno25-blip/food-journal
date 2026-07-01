export type Category =
  | 'Ristorante'
  | 'Pizzeria'
  | 'Pub'
  | 'Bar'
  | 'Fast Food'
  | 'Altro';

export const CATEGORIES: Category[] = [
  'Ristorante',
  'Pizzeria',
  'Pub',
  'Bar',
  'Fast Food',
  'Altro',
];

export interface Place {
  id: number;
  name: string;
  category: Category;
  address: string | null;
  city: string | null;
  avgPrice: number | null;
  notes: string | null;
  createdAt: string;
}

export interface Visit {
  id: number;
  placeId: number;
  date: string;
  rating: number;
  spend: number | null;
  notes: string | null;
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
};

export interface PlaceFilter {
  search?: string;
  category?: Category;
  city?: string;
  minRating?: number;
  minPrice?: number;
  maxPrice?: number;
}
