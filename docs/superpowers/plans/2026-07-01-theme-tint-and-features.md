# Tinted Theme + Lightweight Features Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The whole app is tinted by a user-picked hue chosen on a circular hue wheel; plus four lightweight features: "to try" list, favorites, weighted random place suggester, automatic daily backups.

**Architecture:** The persisted personalization unit becomes a hue (0–359, or -1 for neutral). `buildPalette(mode, hue)` derives every palette slot via HSL so screens keep consuming `palette` unchanged. New place flags land as SQLite columns behind a `PRAGMA user_version` migration runner. The suggester and backup-rotation logic are pure functions tested in Jest; thin wrappers touch Expo APIs.

**Tech Stack:** Expo SDK 57, expo-router, expo-sqlite, AsyncStorage, `reanimated-color-picker` (new dep, pure JS), Jest 29 + node:sqlite mock.

## Global Constraints

- All npm installs need `--legacy-peer-deps` (jest-expo peer conflict).
- Jest must stay v29; tests run via `npm test` (jest-expo preset, node:sqlite mock mapped to `expo-sqlite`).
- New dependencies must be pure JS or Expo SDK modules (app ships as standalone Android APK).
- expo-file-system classic API imports from `expo-file-system/legacy`.
- `tsconfig.json` excludes `tests/`; `npx tsc --noEmit` type-checks only the app.
- Test DB setup pattern: `SQLite.openDatabaseSync(':memory:')` + `__setDbForTests`.
- UI strings live in `src/i18n/strings.ts` in ALL six languages (it, en, es, fr, de, pt).
- Work on branch `feat/theme-and-extras`; commit after every task.

---

### Task 1: Palette derivation from hue (`buildPalette`, presets, hex→hue)

**Files:**
- Modify: `src/theme/themes.ts`
- Test: `tests/theme.test.ts` (new)

**Interfaces:**
- Produces: `buildPalette(mode: ThemeMode, hue: number): Palette`, `HUE_PRESETS: number[]`, `NEUTRAL_HUE = -1`, `DEFAULT_HUE = 14`, `hexToHue(hex: string): number`, `resolveInitialHue(storedHue: string | null, legacyAccent: string | null): number`. Existing exports (`palettes`, `ACCENT_PRESETS`, `DEFAULT_ACCENT`, `ratingColor`, `Palette`, `ThemeMode`) stay untouched for now — Tasks 2–3 migrate their consumers, Task 3 deletes the dead ones.

- [ ] **Step 1: Create branch**

```bash
git checkout -b feat/theme-and-extras
```

- [ ] **Step 2: Write the failing test**

Create `tests/theme.test.ts`:

```ts
import {
  buildPalette,
  DEFAULT_HUE,
  hexToHue,
  HUE_PRESETS,
  NEUTRAL_HUE,
  resolveInitialHue,
} from '../src/theme/themes';

test('dark palette is tinted by hue and stays dark', () => {
  const p = buildPalette('dark', 200);
  expect(p.bg).toBe('hsl(200, 22%, 8%)');
  expect(p.surface).toBe('hsl(200, 18%, 13%)');
  expect(p.primary).toBe('hsl(200, 85%, 58%)');
  expect(p.text).toBe('#FFFFFF');
  expect(p.danger).toBe('#E5484D');
});

test('light palette is tinted by hue and stays light', () => {
  const p = buildPalette('light', 30);
  expect(p.bg).toBe('hsl(30, 40%, 97%)');
  expect(p.surface).toBe('#FFFFFF');
  expect(p.primary).toBe('hsl(30, 80%, 50%)');
});

test('neutral hue produces a gray palette', () => {
  const p = buildPalette('dark', NEUTRAL_HUE);
  expect(p.bg).toBe('hsl(0, 0%, 8%)');
  expect(p.primary).toBe('hsl(0, 0%, 62%)');
});

test('hexToHue converts known accents', () => {
  expect(hexToHue('#FF6B3D')).toBe(14); // legacy default orange
  expect(hexToHue('#12A594')).toBe(173); // teal
  expect(hexToHue('#6B7280')).toBe(220); // slate (low sat but not gray)
  expect(hexToHue('#777777')).toBe(NEUTRAL_HUE); // pure gray
  expect(hexToHue('garbage')).toBe(DEFAULT_HUE);
});

test('resolveInitialHue prefers stored hue, falls back to legacy accent, then default', () => {
  expect(resolveInitialHue('200', null)).toBe(200);
  expect(resolveInitialHue('-1', null)).toBe(NEUTRAL_HUE);
  expect(resolveInitialHue('bogus', '#12A594')).toBe(173);
  expect(resolveInitialHue(null, '#12A594')).toBe(173);
  expect(resolveInitialHue(null, null)).toBe(DEFAULT_HUE);
  expect(resolveInitialHue('400', null)).toBe(DEFAULT_HUE); // out of range
});

test('HUE_PRESETS has 10 entries ending with neutral', () => {
  expect(HUE_PRESETS).toHaveLength(10);
  expect(HUE_PRESETS[0]).toBe(DEFAULT_HUE);
  expect(HUE_PRESETS[HUE_PRESETS.length - 1]).toBe(NEUTRAL_HUE);
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npm test -- theme.test`
Expected: FAIL — `buildPalette` is not exported.

- [ ] **Step 4: Implement in `src/theme/themes.ts`**

Add below the existing `palettes` export (keep everything already there):

```ts
/** Sentinel hue meaning "no tint" (gray palette). */
export const NEUTRAL_HUE = -1;
/** Hue of the historical default orange accent #FF6B3D. */
export const DEFAULT_HUE = 14;

/** Quick-pick hues (legacy accents converted); last entry is neutral gray. */
export const HUE_PRESETS: number[] = [
  14, // orange (default)
  358, // red
  336, // pink
  272, // purple
  226, // blue
  206, // sky
  173, // teal
  151, // green
  37, // amber
  NEUTRAL_HUE, // gray
];

/** Derive the full palette from a hue. User controls hue only; saturation
 * and lightness are fixed here to guarantee contrast. */
export function buildPalette(mode: ThemeMode, hue: number): Palette {
  const neutral = hue === NEUTRAL_HUE;
  const h = neutral ? 0 : Math.round(hue);
  const hsl = (sat: number, light: number) =>
    `hsl(${h}, ${neutral ? 0 : sat}%, ${light}%)`;
  if (mode === 'dark') {
    return {
      bg: hsl(22, 8),
      surface: hsl(18, 13),
      surfaceAlt: hsl(16, 17),
      text: '#FFFFFF',
      textMuted: hsl(8, 64),
      primary: neutral ? 'hsl(0, 0%, 62%)' : hsl(85, 58),
      primaryText: '#FFFFFF',
      border: hsl(14, 23),
      danger: '#E5484D',
    };
  }
  return {
    bg: hsl(40, 97),
    surface: '#FFFFFF',
    surfaceAlt: hsl(30, 94),
    text: hsl(25, 9),
    textMuted: hsl(10, 44),
    primary: neutral ? 'hsl(0, 0%, 45%)' : hsl(80, 50),
    primaryText: '#FFFFFF',
    border: hsl(20, 88),
    danger: '#E5484D',
  };
}

/** Hue of a #RRGGBB color; NEUTRAL_HUE for grays, DEFAULT_HUE if unparsable. */
export function hexToHue(hex: string): number {
  const m = /^#?([0-9a-fA-F]{6})$/.exec(hex.trim());
  if (!m) return DEFAULT_HUE;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 0xff;
  const g = (n >> 8) & 0xff;
  const b = n & 0xff;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return NEUTRAL_HUE;
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return (Math.round(h * 60) + 360) % 360;
}

/** Initial hue from AsyncStorage values (new key, legacy accent, or default). */
export function resolveInitialHue(
  storedHue: string | null,
  legacyAccent: string | null
): number {
  if (storedHue != null && storedHue.trim() !== '') {
    const v = Number(storedHue);
    if (Number.isFinite(v) && (v === NEUTRAL_HUE || (v >= 0 && v < 360))) {
      return Math.round(v);
    }
  }
  if (legacyAccent) return hexToHue(legacyAccent);
  return DEFAULT_HUE;
}
```

Note: verify the exact expected hues in the test by computation — if `hexToHue('#6B7280')` rounds differently, fix the test constant to the computed value, not the implementation.

- [ ] **Step 5: Run tests to verify they pass**

Run: `npm test -- theme.test`
Expected: PASS.

- [ ] **Step 6: Type-check and commit**

```bash
npx tsc --noEmit
git add src/theme/themes.ts tests/theme.test.ts
git commit -m "feat: derive full palette from a single hue (buildPalette, presets, hex->hue)"
```

---

### Task 2: ThemeContext stores hue; Settings uses hue preset dots

**Files:**
- Modify: `src/theme/ThemeContext.tsx`
- Modify: `app/(tabs)/settings.tsx:21-101`

**Interfaces:**
- Consumes: `buildPalette`, `DEFAULT_HUE`, `HUE_PRESETS`, `NEUTRAL_HUE`, `resolveInitialHue` from Task 1.
- Produces: `useTheme()` now returns `{ palette, mode, setMode, hue, setHue }` — `accent`/`setAccent` are GONE. AsyncStorage key `fj.hue` (stringified int); legacy `fj.accent` migrated once then removed.

- [ ] **Step 1: Rewrite `src/theme/ThemeContext.tsx`**

Replace the whole file with:

```tsx
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  buildPalette,
  DEFAULT_HUE,
  Palette,
  resolveInitialHue,
  ThemeMode,
} from './themes';

const MODE_KEY = 'fj.theme';
const HUE_KEY = 'fj.hue';
const LEGACY_ACCENT_KEY = 'fj.accent';

interface ThemeContextValue {
  palette: Palette;
  mode: ThemeMode;
  setMode: (m: ThemeMode) => void;
  hue: number;
  setHue: (h: number) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>('dark');
  const [hue, setHueState] = useState<number>(DEFAULT_HUE);

  useEffect(() => {
    AsyncStorage.getItem(MODE_KEY).then((v) => {
      if (v === 'dark' || v === 'light') setModeState(v);
    });
    Promise.all([
      AsyncStorage.getItem(HUE_KEY),
      AsyncStorage.getItem(LEGACY_ACCENT_KEY),
    ]).then(([stored, legacy]) => {
      const h = resolveInitialHue(stored, legacy);
      setHueState(h);
      if (stored == null) {
        AsyncStorage.setItem(HUE_KEY, String(h));
        AsyncStorage.removeItem(LEGACY_ACCENT_KEY);
      }
    });
  }, []);

  const setMode = (m: ThemeMode) => {
    setModeState(m);
    AsyncStorage.setItem(MODE_KEY, m);
  };

  const setHue = (h: number) => {
    setHueState(h);
    AsyncStorage.setItem(HUE_KEY, String(h));
  };

  const value = useMemo<ThemeContextValue>(
    () => ({ palette: buildPalette(mode, hue), mode, setMode, hue, setHue }),
    [mode, hue]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
```

- [ ] **Step 2: Update Settings swatches to hue dots**

In `app/(tabs)/settings.tsx`:
- Change the theme import line to `import { HUE_PRESETS, NEUTRAL_HUE, ThemeMode } from '../../src/theme/themes';`
- Change the hook destructure to `const { palette, mode, setMode, hue, setHue } = useTheme();`
- Replace the `ACCENT_PRESETS.map(...)` swatch block with:

```tsx
      <View style={styles.swatchRow}>
        {HUE_PRESETS.map((h) => (
          <Pressable
            key={h}
            onPress={() => setHue(h)}
            style={[
              styles.swatch,
              {
                backgroundColor:
                  h === NEUTRAL_HUE ? 'hsl(0, 0%, 55%)' : `hsl(${h}, 85%, 55%)`,
                borderColor: hue === h ? palette.text : 'transparent',
              },
            ]}
          >
            {hue === h ? (
              <Ionicons name="checkmark" size={20} color="#fff" />
            ) : null}
          </Pressable>
        ))}
      </View>
```

- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit` → 0 errors. Run: `npm test` → all suites PASS.

- [ ] **Step 4: Commit**

```bash
git add src/theme/ThemeContext.tsx "app/(tabs)/settings.tsx"
git commit -m "feat: tinted theme driven by stored hue with legacy accent migration"
```

---

### Task 3: Hue wheel in Settings (`reanimated-color-picker`)

**Files:**
- Modify: `package.json` (new dependency)
- Modify: `app/(tabs)/settings.tsx` (wheel above the preset dots)
- Modify: `src/theme/themes.ts` (delete dead exports `dark`, `light`, `palettes`, `ACCENT_PRESETS`, `DEFAULT_ACCENT`)

**Interfaces:**
- Consumes: `hue`, `setHue` from `useTheme()`; `hexToHue` from themes.
- Produces: nothing new for later tasks.

- [ ] **Step 1: Install the library**

```bash
npm install reanimated-color-picker --legacy-peer-deps
```

Then open `node_modules/reanimated-color-picker/README.md` (or `lib/typescript`) and confirm: (a) the `HueCircular` panel component exists, (b) the JS-thread completion callback name — current versions expose `onCompleteJS` (older ones only `onComplete`, which is a worklet). Use whichever JS-thread variant exists.

- [ ] **Step 2: Add the wheel to Settings**

In `app/(tabs)/settings.tsx` add imports:

```tsx
import ColorPicker, { HueCircular } from 'reanimated-color-picker';
import { hexToHue, HUE_PRESETS, NEUTRAL_HUE, ThemeMode } from '../../src/theme/themes';
```

Insert between the `{t('appColor')}` section label and the preset dots row:

```tsx
      <ColorPicker
        value={`hsl(${hue === NEUTRAL_HUE ? 0 : hue}, 100%, 50%)`}
        onCompleteJS={(c) => setHue(hexToHue(c.hex))}
        style={styles.wheelWrap}
      >
        <HueCircular
          thumbSize={28}
          containerStyle={[styles.wheel, { backgroundColor: palette.bg }]}
        />
      </ColorPicker>
```

(Adjust the callback prop name to what Step 1 found.) Add styles:

```ts
  wheelWrap: { alignItems: 'center', marginBottom: 14 },
  wheel: { width: 230, height: 230 },
```

- [ ] **Step 3: Delete dead exports from `src/theme/themes.ts`**

Remove `export const dark`, `export const light`, `export const palettes`, `export const ACCENT_PRESETS`, `export const DEFAULT_ACCENT`. Keep `Palette`, `ThemeMode`, everything from Task 1, and `ratingColor`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit` → 0 errors (any remaining import of a deleted export shows up here — fix it by switching to the hue API).
Run: `npm test` → PASS.
Run: `npx expo export --platform android` → bundle succeeds (proves the new dep bundles for the APK).

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json "app/(tabs)/settings.tsx" src/theme/themes.ts
git commit -m "feat: circular hue wheel in settings via reanimated-color-picker"
```

---

### Task 4: DB migration runner + `to_try`/`favorite` columns

**Files:**
- Modify: `src/db/schema.ts`
- Modify: `src/db/database.ts`
- Test: `tests/migrations.test.ts` (new)

**Interfaces:**
- Produces: `initDatabase()` now migrates existing DBs via `PRAGMA user_version`; `places` table has `to_try INTEGER NOT NULL DEFAULT 0` and `favorite INTEGER NOT NULL DEFAULT 0`; `LATEST_DB_VERSION = 1` exported from `database.ts`.

- [ ] **Step 1: Write the failing test**

Create `tests/migrations.test.ts`:

```ts
import * as SQLite from 'expo-sqlite';
import { __setDbForTests, initDatabase } from '../src/db/database';

// The schema as it shipped before versioning existed (v0).
const V0_SCHEMA = `
CREATE TABLE places (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  address TEXT,
  city TEXT,
  notes TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE visits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  place_id INTEGER NOT NULL,
  date TEXT NOT NULL,
  rating INTEGER NOT NULL,
  spend REAL,
  notes TEXT,
  FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE
);
CREATE TABLE dishes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  place_id INTEGER NOT NULL,
  visit_id INTEGER,
  name TEXT NOT NULL,
  price REAL,
  rating INTEGER,
  notes TEXT,
  FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE
);
CREATE TABLE media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  place_id INTEGER,
  dish_id INTEGER,
  kind TEXT NOT NULL,
  path TEXT NOT NULL
);
`;

async function columnNames(d: any, table: string): Promise<string[]> {
  const rows = await d.getAllAsync(`PRAGMA table_info(${table})`);
  return rows.map((r: { name: string }) => r.name);
}

test('fresh database has to_try and favorite and latest user_version', async () => {
  const d = SQLite.openDatabaseSync(':memory:');
  __setDbForTests(d as never);
  await initDatabase();
  const cols = await columnNames(d, 'places');
  expect(cols).toContain('to_try');
  expect(cols).toContain('favorite');
  const v = await (d as any).getFirstAsync('PRAGMA user_version');
  expect(v.user_version).toBe(1);
});

test('v0 database is upgraded in place, preserving data', async () => {
  const d = SQLite.openDatabaseSync(':memory:');
  (d as any).execSync(V0_SCHEMA);
  (d as any).execSync(
    `INSERT INTO places (name, category, created_at) VALUES ('Mario', 'Pizzeria', '2026-01-01')`
  );
  __setDbForTests(d as never);
  await initDatabase();
  const p = await (d as any).getFirstAsync('SELECT * FROM places');
  expect(p.name).toBe('Mario');
  expect(p.to_try).toBe(0);
  expect(p.favorite).toBe(0);
  const v = await (d as any).getFirstAsync('PRAGMA user_version');
  expect(v.user_version).toBe(1);
});

test('running initDatabase twice is harmless', async () => {
  const d = SQLite.openDatabaseSync(':memory:');
  __setDbForTests(d as never);
  await initDatabase();
  await initDatabase();
  const cols = await columnNames(d, 'places');
  expect(cols).toContain('to_try');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- migrations.test`
Expected: FAIL — `to_try` column missing / user_version 0.

- [ ] **Step 3: Implement**

`src/db/schema.ts` — add the two columns to the `places` CREATE TABLE:

```ts
CREATE TABLE IF NOT EXISTS places (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  address TEXT,
  city TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  to_try INTEGER NOT NULL DEFAULT 0,
  favorite INTEGER NOT NULL DEFAULT 0
);
```

`src/db/database.ts` — replace `initDatabase` with:

```ts
export const LATEST_DB_VERSION = 1;

/** MIGRATIONS[n] upgrades a database from version n to n+1. */
const MIGRATIONS: string[][] = [
  [
    'ALTER TABLE places ADD COLUMN to_try INTEGER NOT NULL DEFAULT 0;',
    'ALTER TABLE places ADD COLUMN favorite INTEGER NOT NULL DEFAULT 0;',
  ],
];

export async function initDatabase(): Promise<void> {
  const d = getDb();
  await d.execAsync('PRAGMA foreign_keys = ON;');
  const hasPlaces = await d.getFirstAsync<{ name: string }>(
    `SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'places'`
  );
  if (!hasPlaces) {
    // Fresh install: full schema already includes the latest columns.
    await d.execAsync(SCHEMA_SQL);
    await d.execAsync(`PRAGMA user_version = ${LATEST_DB_VERSION}`);
    return;
  }
  const row = await d.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version'
  );
  let version = row?.user_version ?? 0;
  while (version < LATEST_DB_VERSION) {
    for (const sql of MIGRATIONS[version]) await d.execAsync(sql);
    version += 1;
    await d.execAsync(`PRAGMA user_version = ${version}`);
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: migrations.test PASS and every pre-existing suite still PASS (they build the schema directly with `SCHEMA_SQL`, which now includes the columns).

- [ ] **Step 5: Type-check and commit**

```bash
npx tsc --noEmit
git add src/db/schema.ts src/db/database.ts tests/migrations.test.ts
git commit -m "feat: user_version migration runner; places gains to_try and favorite"
```

---

### Task 5: Domain + repositories + backup support for toTry/favorite

**Files:**
- Modify: `src/domain/types.ts` (Place, PlaceFilter)
- Modify: `src/repositories/places.ts`
- Modify: `src/repositories/visits.ts` (addVisit clears to_try)
- Modify: `src/repositories/backup.ts`
- Modify: `src/domain/import.ts`, `src/domain/export.ts`
- Modify: `app/place/edit.tsx` (minimal: pass new fields so tsc passes — real UI in Task 6)
- Test: extend `tests/places.repo.test.ts`, `tests/visits.repo.test.ts`, `tests/import.test.ts`, `tests/export.test.ts`

**Interfaces:**
- Consumes: `to_try`/`favorite` columns from Task 4.
- Produces: `Place` gains `toTry: boolean; favorite: boolean`. `PlaceFilter` gains `toTry?: boolean; favorite?: boolean`. `createPlace` input now requires both flags. `updatePlace` accepts partial `{ toTry?, favorite? }`. `listPlaces({ favorite: true })` / `({ toTry: true })` filter. `addVisit` sets `to_try = 0` on the visited place.

- [ ] **Step 1: Write failing tests**

Append to `tests/places.repo.test.ts` (and add `toTry: false, favorite: false` to every existing `createPlace` call in this file and in every other test file that calls it — grep for `createPlace(`):

```ts
test('favorite and toTry are stored and filterable', async () => {
  await createPlace({
    name: 'Fav', category: 'Bar', address: null, city: null, notes: null,
    toTry: false, favorite: true,
  });
  await createPlace({
    name: 'Wish', category: 'Bar', address: null, city: null, notes: null,
    toTry: true, favorite: false,
  });
  expect((await listPlaces({ favorite: true })).map((p) => p.name)).toEqual(['Fav']);
  expect((await listPlaces({ toTry: true })).map((p) => p.name)).toEqual(['Wish']);
  const all = await listPlaces();
  expect(all.find((p) => p.name === 'Fav')?.favorite).toBe(true);
  expect(all.find((p) => p.name === 'Wish')?.toTry).toBe(true);
});

test('updatePlace toggles favorite and toTry', async () => {
  const id = await createPlace({
    name: 'P', category: 'Bar', address: null, city: null, notes: null,
    toTry: false, favorite: false,
  });
  await updatePlace(id, { favorite: true, toTry: true });
  const p = await getPlace(id);
  expect(p?.favorite).toBe(true);
  expect(p?.toTry).toBe(true);
});
```

Append to `tests/visits.repo.test.ts`:

```ts
test('adding a visit clears the toTry flag', async () => {
  const id = await createPlace({
    name: 'Nuovo', category: 'Pizzeria', address: null, city: null, notes: null,
    toTry: true, favorite: false,
  });
  await addVisit({ placeId: id, date: '2026-07-01', rating: 8, spend: null, notes: null });
  expect((await getPlace(id))?.toTry).toBe(false);
});
```

(import `createPlace`/`getPlace` from the places repo in that file.)

Append to `tests/import.test.ts`:

```ts
test('legacy backup without flags imports with false defaults', () => {
  const legacy = JSON.stringify({
    version: 1,
    places: [{ id: 1, name: 'Old', category: 'Bar', address: null, city: null, notes: null, createdAt: '2026-01-01' }],
    visits: [], dishes: [], media: [],
  });
  const b = parseBackup(legacy);
  expect(b.places[0].toTry).toBe(false);
  expect(b.places[0].favorite).toBe(false);
});
```

Append to `tests/export.test.ts`:

```ts
test('csv includes favorite and to_try columns', () => {
  const b: Backup = {
    version: 1,
    places: [{ id: 1, name: 'P', category: 'Bar', address: null, city: 'Roma', notes: null, createdAt: '2026-01-01', toTry: false, favorite: true }],
    visits: [{ id: 1, placeId: 1, date: '2026-07-01', rating: 9, spend: 20, notes: null }],
    dishes: [], media: [],
  };
  const csv = toCsv(b);
  expect(csv.split('\n')[0]).toBe('place_name,category,city,favorite,to_try,date,rating,spend,notes');
  expect(csv.split('\n')[1]).toContain(',1,0,');
});
```

(Existing tests in these files that build `Place` literals need the two new fields added.)

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: new tests FAIL (missing fields/filters); old ones may fail on `createPlace` binding errors until implementation lands.

- [ ] **Step 3: Implement**

`src/domain/types.ts` — `Place` gains:

```ts
  toTry: boolean;
  favorite: boolean;
```

`PlaceFilter` gains:

```ts
  toTry?: boolean;
  favorite?: boolean;
```

`src/repositories/places.ts`:
- `PlaceRow` gains `to_try: number; favorite: number;`
- `mapPlace` gains `toTry: r.to_try === 1, favorite: r.favorite === 1,`
- `createPlace`:

```ts
  const res = await db.runAsync(
    `INSERT INTO places (name, category, address, city, notes, created_at, to_try, favorite)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [input.name, input.category, input.address, input.city, input.notes,
     createdAt, input.toTry ? 1 : 0, input.favorite ? 1 : 0]
  );
```

- `updatePlace`: add `toTry: 'to_try', favorite: 'favorite'` to the column map and convert booleans when pushing values:

```ts
      const raw = (input as Record<string, unknown>)[key];
      cols.push(`${col} = ?`);
      vals.push(typeof raw === 'boolean' ? (raw ? 1 : 0) : ((raw as string | number | null) ?? null));
```

- `listPlaces`: add to the WHERE builder:

```ts
  if (f.favorite) where.push(`p.favorite = 1`);
  if (f.toTry) where.push(`p.to_try = 1`);
```

and add `p.to_try, p.favorite` to the SELECT column list.

`src/repositories/visits.ts` — in `addVisit`, after the INSERT:

```ts
  await db.runAsync(`UPDATE places SET to_try = 0 WHERE id = ?`, [v.placeId]);
```

`src/repositories/backup.ts` — `loadBackup` places mapping gains `toTry: r.to_try === 1, favorite: r.favorite === 1,`; `restoreBackup` places INSERT becomes:

```ts
    await db.runAsync(
      `INSERT INTO places (id, name, category, address, city, notes, created_at, to_try, favorite)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [p.id, p.name, p.category, p.address, p.city, p.notes, p.createdAt,
       p.toTry ? 1 : 0, p.favorite ? 1 : 0]
    );
```

`src/domain/import.ts` — normalize flags in the return:

```ts
  return {
    version: 1,
    places: (b.places as Record<string, unknown>[]).map((p) => ({
      ...(p as unknown as Backup['places'][number]),
      toTry: p.toTry === true,
      favorite: p.favorite === true,
    })),
    visits: b.visits as Backup['visits'],
    dishes: b.dishes as Backup['dishes'],
    media: b.media as Backup['media'],
  };
```

`src/domain/export.ts` — `CSV_HEADER` becomes:

```ts
const CSV_HEADER = [
  'place_name', 'category', 'city', 'favorite', 'to_try',
  'date', 'rating', 'spend', 'notes',
];
```

and the row builder inserts after the city field:

```ts
        csvField(p ? (p.favorite ? 1 : 0) : ''),
        csvField(p ? (p.toTry ? 1 : 0) : ''),
```

`app/place/edit.tsx` — minimal compile fix (full UI in Task 6): in `save()`, build the create input as `{ ...input, toTry: false, favorite: false }` for `createPlace`, leave `updatePlace(id!, input)` unchanged (partial update, flags untouched).

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test` → all PASS. Run: `npx tsc --noEmit` → 0 errors.

- [ ] **Step 5: Commit**

```bash
git add src/domain/types.ts src/repositories/places.ts src/repositories/visits.ts src/repositories/backup.ts src/domain/import.ts src/domain/export.ts app/place/edit.tsx tests/
git commit -m "feat: toTry/favorite through domain, repos, backup, import/export"
```

---

### Task 6: UI for "da provare" + preferiti (form switch, star, badges, filter chips)

**Files:**
- Modify: `src/i18n/strings.ts` (2 new keys × 6 languages)
- Modify: `app/place/edit.tsx` (switch; hide first-visit when toTry)
- Modify: `app/place/[id].tsx` (star toggle in header, toTry badge)
- Modify: `app/(tabs)/places.tsx` (star + badge on cards)
- Modify: `src/ui/FilterBar.tsx` (two filter chips)

**Interfaces:**
- Consumes: `Place.toTry/favorite`, `PlaceFilter.toTry/favorite`, `updatePlace` from Task 5.
- Produces: i18n keys `toTry`, `favorites`.

- [ ] **Step 1: Add strings**

In `src/i18n/strings.ts` add to each language dict:

| lang | toTry | favorites |
|---|---|---|
| it | `Da provare` | `Preferiti` |
| en | `To try` | `Favorites` |
| es | `Por probar` | `Favoritos` |
| fr | `À essayer` | `Favoris` |
| de | `Zum Ausprobieren` | `Favoriten` |
| pt | `Para provar` | `Favoritos` |

- [ ] **Step 2: Place form (`app/place/edit.tsx`)**

- Add state `const [toTry, setToTry] = useState(false);` and in the edit-mode loader set `setToTry(p.toTry);`.
- Import `Switch` from `react-native`. Below the city field add:

```tsx
      <View style={styles.switchRow}>
        <Text style={[styles.label, { color: palette.textMuted }]}>{t('toTry')}</Text>
        <Switch
          value={toTry}
          onValueChange={setToTry}
          trackColor={{ true: palette.primary }}
        />
      </View>
```

with style `switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },`.
- Wrap the first-visit block condition: `{isNew && !toTry && ( ... )}`.
- In `save()`: `createPlace({ ...input, toTry, favorite: false })`; skip the `addVisit` call when `toTry` is true; in edit mode `updatePlace(id!, { ...input, toTry })`.

- [ ] **Step 3: Place detail (`app/place/[id].tsx`)**

- Import `updatePlace` alongside the existing places-repo imports.
- Add to `headerRight` (before the edit pencil):

```tsx
              <Pressable
                onPress={async () => {
                  if (!place) return;
                  await updatePlace(id, { favorite: !place.favorite });
                  load();
                }}
              >
                <Ionicons
                  name={place?.favorite ? 'star' : 'star-outline'}
                  size={22}
                  color={place?.favorite ? '#F5C518' : palette.text}
                />
              </Pressable>
```

- Under the category/city line in the header block, when `place.toTry`:

```tsx
          {place.toTry ? (
            <Text style={{ color: palette.primary, marginTop: 4, fontWeight: '700' }}>
              {t('toTry')}
            </Text>
          ) : null}
```

- [ ] **Step 4: Place cards (`app/(tabs)/places.tsx`)**

In `PlaceCard`, replace the `badgeTop` block with a row holding an optional toTry pill + star + rating badge:

```tsx
        <View style={styles.badgeTop}>
          {place.toTry ? (
            <View style={styles.toTryPill}>
              <Text style={styles.toTryText}>{t('toTry')}</Text>
            </View>
          ) : null}
          <View style={{ flex: 1 }} />
          {place.favorite ? (
            <Ionicons name="star" size={20} color="#F5C518" style={{ marginRight: 8 }} />
          ) : null}
          <RatingBadge value={place.avgRating} size="lg" />
        </View>
```

`PlaceCard` needs `const { t } = useI18n();` (import `useI18n`). Update styles:

```ts
  badgeTop: { padding: 12, flexDirection: 'row', alignItems: 'center' },
  toTryPill: {
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  toTryText: { color: '#fff', fontSize: 12, fontWeight: '700' },
```

- [ ] **Step 5: Filter chips (`src/ui/FilterBar.tsx`)**

After the search `TextInput` add:

```tsx
      <View style={styles.flagRow}>
        <FlagChip
          label={`⭐ ${t('favorites')}`}
          active={!!filter.favorite}
          onPress={() =>
            onChange({ ...filter, favorite: filter.favorite ? undefined : true })
          }
        />
        <FlagChip
          label={t('toTry')}
          active={!!filter.toTry}
          onPress={() =>
            onChange({ ...filter, toTry: filter.toTry ? undefined : true })
          }
        />
      </View>
```

Add the component in the same file:

```tsx
function FlagChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const { palette } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.flagChip,
        {
          backgroundColor: active ? palette.primary : palette.surfaceAlt,
          borderColor: active ? palette.primary : palette.border,
        },
      ]}
    >
      <Text style={{ color: active ? palette.primaryText : palette.text, fontWeight: '600' }}>
        {label}
      </Text>
    </Pressable>
  );
}
```

(import `Pressable`; styles: `flagRow: { flexDirection: 'row', gap: 8, marginTop: 8 },` and `flagChip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1 },`)

- [ ] **Step 6: Verify and commit**

Run: `npx tsc --noEmit` → 0 errors. Run: `npm test` → PASS.

```bash
git add src/i18n/strings.ts app/place/edit.tsx "app/place/[id].tsx" "app/(tabs)/places.tsx" src/ui/FilterBar.tsx
git commit -m "feat: to-try and favorites UI (form switch, star toggle, badges, filter chips)"
```

---

### Task 7: "Dove andiamo stasera?" — weighted random suggester

**Files:**
- Create: `src/domain/suggest.ts`
- Create: `src/ui/SuggestModal.tsx`
- Modify: `app/(tabs)/index.tsx` (entry card)
- Modify: `src/i18n/strings.ts` (5 keys × 6 languages)
- Test: `tests/suggest.test.ts` (new)

**Interfaces:**
- Consumes: `PlaceWithRating`, `listPlaces`, `listCities`, `getCategories`.
- Produces: `pickRandomPlace(places: PlaceWithRating[], rng?: () => number): PlaceWithRating | null`; `<SuggestModal visible onClose />` component.

- [ ] **Step 1: Write the failing test**

Create `tests/suggest.test.ts`:

```ts
import { pickRandomPlace } from '../src/domain/suggest';
import { PlaceWithRating } from '../src/domain/types';

function place(name: string, avgRating: number | null): PlaceWithRating {
  return {
    id: name.length, name, category: 'Bar', address: null, city: null,
    notes: null, createdAt: '2026-01-01', toTry: false, favorite: false,
    avgRating, visitCount: avgRating == null ? 0 : 1, avgSpend: null, totalSpend: 0,
  };
}

test('empty list returns null', () => {
  expect(pickRandomPlace([], () => 0.5)).toBeNull();
});

test('single place is always picked', () => {
  const p = place('Solo', 9);
  expect(pickRandomPlace([p], () => 0.99)?.name).toBe('Solo');
});

test('weighting favors higher ratings deterministically', () => {
  const a = place('Top', 9); // weight 9 -> covers r in [0, 9)
  const b = place('Meh', 1); // weight 1 -> covers r in [9, 10)
  expect(pickRandomPlace([a, b], () => 0.5)?.name).toBe('Top'); // r = 5
  expect(pickRandomPlace([a, b], () => 0.95)?.name).toBe('Meh'); // r = 9.5
});

test('unrated place gets default weight 6', () => {
  const rated = place('Rated', 4); // covers [0, 4)
  const unrated = place('New', null); // covers [4, 10)
  expect(pickRandomPlace([rated, unrated], () => 0.5)?.name).toBe('New'); // r = 5
  expect(pickRandomPlace([rated, unrated], () => 0.3)?.name).toBe('Rated'); // r = 3
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- suggest.test`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `src/domain/suggest.ts`**

```ts
import { PlaceWithRating } from './types';

/** Weight for places with no visits yet, so new entries get a fair chance. */
const UNRATED_WEIGHT = 6;

/** Weighted random pick: weight = average rating (or UNRATED_WEIGHT). */
export function pickRandomPlace(
  places: PlaceWithRating[],
  rng: () => number = Math.random
): PlaceWithRating | null {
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- suggest.test` → PASS.

- [ ] **Step 5: Add strings**

Add to each dict in `src/i18n/strings.ts`:

| key | it | en | es | fr | de | pt |
|---|---|---|---|---|---|---|
| whereTonight | Dove andiamo stasera? | Where to tonight? | ¿Dónde vamos esta noche? | Où va-t-on ce soir ? | Wohin heute Abend? | Onde vamos hoje à noite? |
| pick | Pesca! | Pick! | ¡Elige! | Tire ! | Auslosen! | Sortear! |
| repick | Ripesca | Pick again | Otra vez | Retirer | Nochmal | De novo |
| openPlace | Apri scheda | Open place | Abrir ficha | Ouvrir la fiche | Ort öffnen | Abrir ficha |
| noSuggestion | Nessun locale trovato. | No place found. | Ningún local encontrado. | Aucun lieu trouvé. | Kein Ort gefunden. | Nenhum local encontrado. |

- [ ] **Step 6: Create `src/ui/SuggestModal.tsx`**

```tsx
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { getCategories } from '../domain/categories';
import { pickRandomPlace } from '../domain/suggest';
import { PlaceWithRating } from '../domain/types';
import { useI18n } from '../i18n/I18nContext';
import { listCities, listPlaces } from '../repositories/places';
import { useTheme } from '../theme/ThemeContext';
import { Button, Dropdown } from './Controls';
import { RatingBadge } from './RatingBadge';

const ALL = '__all__';

export function SuggestModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { palette } = useTheme();
  const { t } = useI18n();
  const router = useRouter();
  const [categories, setCategories] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [category, setCategory] = useState<string>(ALL);
  const [city, setCity] = useState<string>(ALL);
  const [result, setResult] = useState<PlaceWithRating | null>(null);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setResult(null);
    setSearched(false);
    getCategories().then(setCategories);
    listCities().then(setCities);
  }, [visible]);

  const pick = async () => {
    const places = await listPlaces({
      category: category === ALL ? undefined : category,
      city: city === ALL ? undefined : city,
    });
    setResult(pickRandomPlace(places));
    setSearched(true);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: palette.surface }]}
          onPress={(e) => e.stopPropagation()}
        >
          <Text style={[styles.title, { color: palette.text }]}>
            {t('whereTonight')}
          </Text>
          <Dropdown
            label={t('category')}
            value={category}
            options={[ALL, ...categories]}
            labelOf={(v) => (v === ALL ? t('allCategories') : v)}
            onChange={setCategory}
          />
          <View style={{ height: 10 }} />
          {cities.length > 0 && (
            <Dropdown
              label={t('city')}
              value={city}
              options={[ALL, ...cities]}
              labelOf={(v) => (v === ALL ? t('allCities') : v)}
              onChange={setCity}
            />
          )}
          <View style={{ height: 16 }} />

          {result ? (
            <Pressable
              onPress={() => {
                onClose();
                router.push(`/place/${result.id}`);
              }}
              style={[styles.result, { backgroundColor: palette.surfaceAlt, borderColor: palette.border }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: palette.text, fontSize: 18, fontWeight: '800' }}>
                  {result.name}
                </Text>
                <Text style={{ color: palette.textMuted, marginTop: 2 }}>
                  {result.category}
                  {result.city ? ` · ${result.city}` : ''}
                </Text>
                <Text style={{ color: palette.primary, marginTop: 6, fontWeight: '700' }}>
                  {t('openPlace')} →
                </Text>
              </View>
              <RatingBadge value={result.avgRating} size="lg" />
            </Pressable>
          ) : searched ? (
            <Text style={{ color: palette.textMuted, textAlign: 'center', marginBottom: 12 }}>
              {t('noSuggestion')}
            </Text>
          ) : null}

          <Button title={result ? t('repick') : t('pick')} onPress={pick} />
          <View style={{ height: 8 }} />
          <Button title={t('close')} variant="ghost" onPress={onClose} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 36,
  },
  title: { fontSize: 18, fontWeight: '800', marginBottom: 14 },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
});
```

- [ ] **Step 7: Entry card on the dashboard (`app/(tabs)/index.tsx`)**

Add state + imports (`Pressable`, `Ionicons`, `SuggestModal`):

```tsx
const [suggestOpen, setSuggestOpen] = useState(false);
```

At the end of the ScrollView content:

```tsx
      <Pressable
        onPress={() => setSuggestOpen(true)}
        style={[styles.suggestBtn, { backgroundColor: palette.primary }]}
      >
        <Ionicons name="dice-outline" size={22} color={palette.primaryText} />
        <Text style={{ color: palette.primaryText, fontSize: 16, fontWeight: '800' }}>
          {t('whereTonight')}
        </Text>
      </Pressable>
      <SuggestModal visible={suggestOpen} onClose={() => setSuggestOpen(false)} />
```

Style: `suggestBtn: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', paddingVertical: 16, borderRadius: 14, marginTop: 16 },`

(The unused `router` variable in this file can be removed while touching it.)

- [ ] **Step 8: Verify and commit**

Run: `npx tsc --noEmit` → 0 errors. Run: `npm test` → PASS.

```bash
git add src/domain/suggest.ts src/ui/SuggestModal.tsx "app/(tabs)/index.tsx" src/i18n/strings.ts tests/suggest.test.ts
git commit -m "feat: weighted 'where to tonight' random place suggester"
```

---

### Task 8: Automatic daily backups

**Files:**
- Create: `src/domain/autoBackupPlan.ts` (pure — no Expo imports)
- Create: `src/repositories/autoBackup.ts` (FileSystem wrapper)
- Modify: `app/_layout.tsx` (run after DB init)
- Modify: `app/(tabs)/settings.tsx` (last-backup info + share in the data sheet)
- Modify: `src/i18n/strings.ts` (2 keys × 6 languages)
- Test: `tests/autoBackupPlan.test.ts` (new)

**Interfaces:**
- Consumes: `loadBackup`, `toJson`.
- Produces: `planAutoBackup(existing: string[], todayStamp: string): { skip: boolean; filename?: string; toDelete: string[] }`; `runAutoBackup(): Promise<void>`; `latestAutoBackup(): Promise<{ uri: string; date: string } | null>`.

- [ ] **Step 1: Write the failing test**

Create `tests/autoBackupPlan.test.ts`:

```ts
import { AUTO_BACKUP_KEEP, planAutoBackup } from '../src/domain/autoBackupPlan';

test('first backup of the day is written', () => {
  const plan = planAutoBackup([], '20260701');
  expect(plan.skip).toBe(false);
  expect(plan.filename).toBe('auto-20260701.json');
  expect(plan.toDelete).toEqual([]);
});

test('second run on the same day is skipped', () => {
  const plan = planAutoBackup(['auto-20260701.json'], '20260701');
  expect(plan.skip).toBe(true);
});

test('keeps only the newest AUTO_BACKUP_KEEP files', () => {
  const existing = [
    'auto-20260625.json', 'auto-20260626.json', 'auto-20260627.json',
    'auto-20260628.json', 'auto-20260629.json',
  ];
  const plan = planAutoBackup(existing, '20260701');
  expect(plan.skip).toBe(false);
  expect(plan.toDelete).toEqual(['auto-20260625.json']);
  expect(AUTO_BACKUP_KEEP).toBe(5);
});

test('ignores foreign files in the directory', () => {
  const plan = planAutoBackup(['notes.txt', 'auto-20260630.json'], '20260701');
  expect(plan.skip).toBe(false);
  expect(plan.toDelete).toEqual([]);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- autoBackupPlan`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `src/domain/autoBackupPlan.ts`**

```ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- autoBackupPlan` → PASS.

- [ ] **Step 5: Implement `src/repositories/autoBackup.ts`**

```ts
import * as FileSystem from 'expo-file-system/legacy';
import { planAutoBackup } from '../domain/autoBackupPlan';
import { toJson } from '../domain/export';
import { loadBackup } from './backup';

const DIR = `${FileSystem.documentDirectory}backups/`;

/** Write at most one JSON backup per day, keeping the newest 5. */
export async function runAutoBackup(): Promise<void> {
  try {
    const info = await FileSystem.getInfoAsync(DIR);
    if (!info.exists) {
      await FileSystem.makeDirectoryAsync(DIR, { intermediates: true });
    }
    const existing = await FileSystem.readDirectoryAsync(DIR);
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const plan = planAutoBackup(existing, stamp);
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
```

- [ ] **Step 6: Hook into app start (`app/_layout.tsx`)**

```tsx
import { runAutoBackup } from '../src/repositories/autoBackup';
// in RootLayout's useEffect:
    initDatabase()
      .then(() => runAutoBackup())
      .catch((e) => console.error('DB init failed', e))
      .finally(() => setReady(true));
```

- [ ] **Step 7: Strings + data sheet**

Strings for each dict:

| key | it | en | es | fr | de | pt |
|---|---|---|---|---|---|---|
| lastAutoBackup | Ultimo backup automatico | Last automatic backup | Última copia automática | Dernière sauvegarde auto | Letztes Auto-Backup | Último backup automático |
| shareAutoBackup | Condividi ultimo backup | Share latest backup | Compartir última copia | Partager la dernière sauvegarde | Letztes Backup teilen | Partilhar último backup |

In `app/(tabs)/settings.tsx`: import `latestAutoBackup`, add:

```tsx
const [lastAuto, setLastAuto] = useState<{ uri: string; date: string } | null>(null);
useEffect(() => {
  if (dataOpen) latestAutoBackup().then(setLastAuto);
}, [dataOpen]);
```

(import `useEffect`.) Inside the sheet's button group, after the import button:

```tsx
              {lastAuto ? (
                <>
                  <Text style={{ color: palette.textMuted, textAlign: 'center', marginTop: 4 }}>
                    {t('lastAutoBackup')}: {lastAuto.date}
                  </Text>
                  <Button
                    title={t('shareAutoBackup')}
                    variant="ghost"
                    onPress={() =>
                      Sharing.shareAsync(lastAuto.uri, { mimeType: 'application/json' })
                    }
                  />
                </>
              ) : null}
```

- [ ] **Step 8: Verify and commit**

Run: `npx tsc --noEmit` → 0 errors. Run: `npm test` → PASS.

```bash
git add src/domain/autoBackupPlan.ts src/repositories/autoBackup.ts app/_layout.tsx "app/(tabs)/settings.tsx" src/i18n/strings.ts tests/autoBackupPlan.test.ts
git commit -m "feat: automatic daily JSON backups with 5-file rotation"
```

---

### Task 9: Final verification and merge

**Files:** none new.

- [ ] **Step 1: Full verification**

```bash
npx tsc --noEmit
npm test
npx expo export --platform android
```

Expected: 0 type errors, all suites pass, Android bundle exports cleanly (APK constraint verified).

- [ ] **Step 2: Live smoke test (only if an emulator is available)**

Use the recipe from memory (`emulator -avd Pixel_7 -gpu host -no-snapshot -feature -Bluetooth -feature -VirtioWifi -no-metrics`, `adb reverse tcp:8081 tcp:8081`, `expo start`, open `exp://127.0.0.1:8081`). Check: hue wheel changes the whole app tint live; presets work; dark/light both tinted; to-try/favorite flows; suggester; settings data sheet shows the auto backup. Skip gracefully if no emulator.

- [ ] **Step 3: Merge**

Use the superpowers:finishing-a-development-branch flow: merge `feat/theme-and-extras` into `master`, delete the branch.
