import * as FileSystem from 'expo-file-system/legacy';

const MEDIA_DIR = FileSystem.documentDirectory + 'media/';

async function ensureDir(): Promise<void> {
  const info = await FileSystem.getInfoAsync(MEDIA_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(MEDIA_DIR, { intermediates: true });
  }
}

function uuid(): string {
  return (
    Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
  );
}

/** Copy a picked file into the app's media dir; returns the stored path. */
export async function saveMediaFile(uri: string, ext: string): Promise<string> {
  await ensureDir();
  const clean = ext.replace(/^\./, '') || 'dat';
  const dest = `${MEDIA_DIR}${uuid()}.${clean}`;
  await FileSystem.copyAsync({ from: uri, to: dest });
  return dest;
}

export async function deleteMediaFile(path: string): Promise<void> {
  try {
    await FileSystem.deleteAsync(path, { idempotent: true });
  } catch {
    // ignore missing files
  }
}

/** Full paths of every file currently in the media dir. */
export async function listMediaFiles(): Promise<string[]> {
  try {
    const names = await FileSystem.readDirectoryAsync(MEDIA_DIR);
    return names.map((n) => MEDIA_DIR + n);
  } catch {
    return []; // dir not created yet
  }
}

/** Delete every file in the media dir (used by the factory reset). */
export async function deleteAllMediaFiles(): Promise<void> {
  for (const path of await listMediaFiles()) {
    await deleteMediaFile(path);
  }
}
