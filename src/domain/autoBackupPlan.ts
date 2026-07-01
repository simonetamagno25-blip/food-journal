export const AUTO_BACKUP_KEEP = 5;

const AUTO_RE = /^auto-\d{8}\.json$/;

export interface AutoBackupPlan {
  skip: boolean;
  filename?: string;
  toDelete: string[];
}

/** Decide whether to write today's backup and which old files to prune.
 * File names sort chronologically (auto-YYYYMMDD.json). */
export function planAutoBackup(
  existing: string[],
  todayStamp: string
): AutoBackupPlan {
  const auto = existing.filter((f) => AUTO_RE.test(f)).sort();
  const filename = `auto-${todayStamp}.json`;
  if (auto.includes(filename)) return { skip: true, toDelete: [] };
  const all = [...auto, filename].sort();
  const toDelete = all
    .slice(0, Math.max(0, all.length - AUTO_BACKUP_KEEP))
    .filter((f) => f !== filename);
  return { skip: false, filename, toDelete };
}
