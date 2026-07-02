import { PlaceWithRating } from './types';

/** Weight for places with no visits yet, so new entries get a fair chance. */
const UNRATED_WEIGHT = 6;

/** Weighted random pick: weight = average rating (or UNRATED_WEIGHT).
 *  Blacklisted ("mai più") places are never suggested. */
export function pickRandomPlace(
  candidates: PlaceWithRating[],
  rng: () => number = Math.random
): PlaceWithRating | null {
  const places = candidates.filter((p) => !p.blacklisted);
  if (places.length === 0) return null;
  const weights = places.map((p) => p.avgRating ?? UNRATED_WEIGHT);
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < places.length; i++) {
    r -= weights[i];
    if (r < 0) return places[i];
  }
  return places[places.length - 1];
}
