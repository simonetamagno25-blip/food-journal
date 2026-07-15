// Merge a shared single-place package into the local database as a new place.
import { PlacePackage } from '../domain/placePackage';
import { addDish } from './dishes';
import { createPlace, setPlaceTags } from './places';
import { addVisit } from './visits';

export async function importPlacePackage(pkg: PlacePackage): Promise<number> {
  const placeId = await createPlace({
    name: pkg.place.name,
    category: pkg.place.category,
    address: pkg.place.address,
    city: pkg.place.city,
    notes: pkg.place.notes,
    toTry: false,
    favorite: false,
  });
  for (const v of pkg.visits) {
    await addVisit({
      placeId,
      date: v.date,
      rating: v.rating,
      spend: v.spend,
      notes: v.notes,
    });
  }
  for (const d of pkg.dishes) {
    await addDish({
      placeId,
      visitId: null,
      name: d.name,
      price: d.price,
      rating: d.rating,
      notes: d.notes,
    });
  }
  await setPlaceTags(placeId, pkg.tags);
  return placeId;
}
