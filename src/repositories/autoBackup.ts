import * as FileSystem from 'expo-file-system/legacy';
import { planAutoBackup } from '../domain/autoBackupPlan';
import { toJson } from '../domain/export';
import { loadBackup } from './backup';

const DIR = `${FileSystem.documentDirectory}backups/`;

/** YYYYMMDD stamp in the device's local timezone. */
function todayStamp(): string {
  const n = new Date();
  return (
    String(n.getFullYear()) +
    String(n.getMonth() + 1).padStart(2, '0') +
    String(n.getDate()).padStart(2, '0')
  );
}

/** Write at most one JSON backup per day, keeping the newest 5. */
export async function runAutoBackup(): Promise<void> {
  try {
    const info = await FileSystem.getInfoAsync(DIR);
    if (!info.exists) {
      await FileSystem.makeDirectoryAsync(DIR, { intermediates: true });
    }
    const existing = await FileSystem.readDirectoryAsync(DIR);
    const plan = planAutoBackup(existing, todayStamp());
    if (plan.skip || !plan.filename) return;
    const backup = await loadBackup();
    await FileSystem.writeAsStringAsync(DIR + plan.filename, toJson(backup));
    for (const f of plan.toDelete) {
      await FileSystem.deleteAsync(DIR + f, { idempotent: true });
    }
  } catch (e) {
    console.warn('auto backup failed', e);
  }
}

/** Newest auto backup on disk, if any. */
export async function latestAutoBackup(): Promise<{
  uri: string;
  date: string;
} | null> {
  try {
    const existing = await FileSystem.readDirectoryAsync(DIR);
    const auto = existing.filter((f) => /^auto-\d{8}\.json$/.test(f)).sort();
    if (auto.length === 0) return null;
    const f = auto[auto.length - 1];
    const raw = f.slice(5, 13);
    return {
      uri: DIR + f,
      date: `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`,
    };
  } catch {
    return null;
  }
}
