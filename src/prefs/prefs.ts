// Display preferences persisted in AsyncStorage (all optional, safe defaults).

export type StartScreen = 'dashboard' | 'places';
export type SortOrder = 'recent' | 'rating' | 'alpha';

export const CURRENCIES = ['€', '$', '£', '¥', 'CHF'] as const;
export type Currency = (typeof CURRENCIES)[number];

export interface Prefs {
  startScreen: StartScreen;
  compactList: boolean;
  sortOrder: SortOrder;
  currency: Currency;
  defaultCategory: string;
}

export const DEFAULT_PREFS: Prefs = {
  startScreen: 'dashboard',
  compactList: false,
  sortOrder: 'recent',
  currency: '€',
  defaultCategory: 'Ristorante',
};

export const PREF_KEYS = {
  startScreen: 'fj.startScreen',
  compactList: 'fj.compactList',
  sortOrder: 'fj.sortOrder',
  currency: 'fj.currency',
  defaultCategory: 'fj.defaultCategory',
} as const;

/** Turn raw stored strings into validated prefs; anything odd → default. */
export function parsePrefs(
  raw: Partial<Record<keyof Prefs, string | null>>
): Prefs {
  const startScreen =
    raw.startScreen === 'places' || raw.startScreen === 'dashboard'
      ? raw.startScreen
      : DEFAULT_PREFS.startScreen;
  const sortOrder =
    raw.sortOrder === 'rating' ||
    raw.sortOrder === 'alpha' ||
    raw.sortOrder === 'recent'
      ? raw.sortOrder
      : DEFAULT_PREFS.sortOrder;
  const currency = (CURRENCIES as readonly string[]).includes(
    raw.currency ?? ''
  )
    ? (raw.currency as Currency)
    : DEFAULT_PREFS.currency;
  return {
    startScreen,
    compactList: raw.compactList === '1',
    sortOrder,
    currency,
    defaultCategory: raw.defaultCategory || DEFAULT_PREFS.defaultCategory,
  };
}
