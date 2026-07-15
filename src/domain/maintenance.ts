/** Files sitting in the media dir that no media row references anymore. */
export function findOrphanFiles(
  diskPaths: string[],
  referencedPaths: string[]
): string[] {
  const referenced = new Set(referencedPaths);
  return diskPaths.filter((p) => !referenced.has(p));
}
