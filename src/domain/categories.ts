import AsyncStorage from '@react-native-async-storage/async-storage';

export const DEFAULT_CATEGORIES = [
  'Ristorante',
  'Pizzeria',
  'Pub',
  'Bar',
  'Fast Food',
  'Altro',
];

const KEY = 'fj.categories';

async function loadCustom(): Promise<string[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? (arr as string[]) : [];
  } catch {
    return [];
  }
}

/** Full category list: defaults plus any user-added ones. */
export async function getCategories(): Promise<string[]> {
  const custom = await loadCustom();
  return [
    ...DEFAULT_CATEGORIES,
    ...custom.filter((c) => !DEFAULT_CATEGORIES.includes(c)),
  ];
}

/** Persist a new custom category (if not already present). Returns the updated list. */
export async function addCategory(name: string): Promise<string[]> {
  const clean = name.trim();
  if (!clean) return getCategories();
  const custom = await loadCustom();
  if (!custom.includes(clean) && !DEFAULT_CATEGORIES.includes(clean)) {
    custom.push(clean);
    await AsyncStorage.setItem(KEY, JSON.stringify(custom));
  }
  return getCategories();
}
