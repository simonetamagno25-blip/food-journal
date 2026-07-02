import { PlaceWithRating } from './types';

/** Weight for places with no visits yet, so new entries get a fair chance. */
const UNRATED_WEIGHT = 6;

/** Minimum average rating required to be suggested (unrated places are exempt). */
const MIN_RATING = 6;

/** Weighted random pick: weight = average rating (or UNRATED_WEIGHT).
 *  Blacklisted ("mai più") places and places rated below MIN_RATING are
 *  never suggested; unrated places (avgRating === null) stay eligible. */
export function pickRandomPlace(
  candidates: PlaceWithRating[],
  rng: () => number = Math.random
): PlaceWithRating | null {
  const places = candidates.filter(
    (p) => !p.blacklisted && (p.avgRating === null || p.avgRating >= MIN_RATING)
  );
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
