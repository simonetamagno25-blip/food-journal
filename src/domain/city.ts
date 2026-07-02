/** Normalize a city name so "pordenone" and "PORDENONE" become one city. */
export function normalizeCity(raw: string): string | null {
  const clean = raw.trim().replace(/\s+/g, ' ');
  if (!clean) return null;
  return clean
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}
