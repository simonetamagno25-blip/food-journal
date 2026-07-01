# Food Journal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build "Food Journal", a fully offline personal mobile app (Expo/React Native) to track restaurants, pizzerias, pubs, bars and other places, their visits, dishes, photos and menus, with a dashboard, search/filters, and JSON/CSV backup.

**Architecture:** Expo Router app in TypeScript. A pure data layer (SQLite via `expo-sqlite`) sits behind repository modules; pure functions compute dashboard stats and export/import payloads. UI screens consume repositories through React hooks. Theme and language live in React Context; media files live on the filesystem with only their paths stored in SQLite.

**Tech Stack:** Expo SDK (latest), React Native, TypeScript, Expo Router, expo-sqlite, expo-file-system, expo-image-picker, expo-document-picker, expo-sharing, AsyncStorage, react-native-reanimated, Jest + jest-expo for tests.

## Global Constraints

- Language: TypeScript everywhere; `strict` mode on.
- 100% offline: no network calls, no auth, no external DB.
- UI is bilingual IT/EN via a string dictionary; default = system language, fallback Italian.
- Dark theme is the default; light theme selectable.
- Categories enum (exact values): `Ristorante | Pizzeria | Pub | Bar | Fast Food | Altro`.
- Ratings are integers 1..10.
- Media (photos/PDF) stored as files under the app document dir; DB stores only relative paths.
- Commit after every task with a conventional-commit message.
- Test runner: `npm test` (jest-expo). Data-layer logic is unit-tested; screens are verified manually on the Android emulator.

---

## File Structure

```
app/                         # Expo Router routes
  _layout.tsx                # Root: providers (theme, i18n, db init)
  (tabs)/_layout.tsx         # Bottom tab navigator
  (tabs)/index.tsx           # Dashboard
  (tabs)/places.tsx          # Places list + search/filters
  (tabs)/dishes.tsx          # Global dishes list
  (tabs)/settings.tsx        # Theme, language, backup
  place/[id].tsx             # Place detail
  place/edit.tsx             # Add/edit place form
  visit/edit.tsx             # Add/edit visit form
  dish/edit.tsx              # Add/edit dish form
src/
  db/
    schema.ts                # SQL DDL + migration/init
    database.ts              # openDatabase + runMigrations
  repositories/
    places.ts                # Place CRUD + queries/filters
    visits.ts                # Visit CRUD + avg rating
    dishes.ts                # Dish CRUD
    media.ts                 # Media CRUD
  domain/
    types.ts                 # Shared TS types & Category enum
    stats.ts                 # Dashboard stat computations (pure)
    export.ts                # Build JSON + CSV payloads (pure)
    import.ts                # Parse & validate JSON payload (pure)
  i18n/
    strings.ts               # IT/EN dictionaries + t() helper
    I18nContext.tsx          # Provider + useI18n hook
  theme/
    themes.ts                # dark/light palettes
    ThemeContext.tsx         # Provider + useTheme hook
  ui/
    Card.tsx, RatingBadge.tsx, StatCard.tsx, FilterBar.tsx  # Reusable UI
  media/
    files.ts                 # save/copy/delete media files (expo-file-system)
    pickers.ts               # image + document pickers
tests/
  stats.test.ts
  export.test.ts
  import.test.ts
  places.repo.test.ts
  visits.repo.test.ts
```

---

### Task 0: Scaffold Expo + TypeScript project

**Files:**
- Create: whole Expo project in repo root (keeps existing `docs/`).
- Modify: `package.json`, `tsconfig.json`, `app.json`.

**Interfaces:**
- Produces: a runnable Expo app, `npm test` wired to jest-expo.

- [ ] **Step 1: Scaffold Expo app into the current repo**

```bash
cd "C:/Users/SimoneTamagno/Desktop/Ristoranti"
npx create-expo-app@latest . --template blank-typescript
```
If it refuses because the dir is non-empty, scaffold into a temp dir and copy files in, preserving `docs/` and `.git/`.

- [ ] **Step 2: Add Expo Router + libraries**

```bash
npx expo install expo-router expo-sqlite expo-file-system expo-image-picker \
  expo-document-picker expo-sharing @react-native-async-storage/async-storage \
  react-native-reanimated react-native-safe-area-context react-native-screens \
  react-native-gesture-handler expo-system-ui
npm install -D jest-expo jest @types/jest
```

- [ ] **Step 3: Configure Router entry + Jest**

In `package.json` set `"main": "expo-router/entry"`, add `"scripts": { "test": "jest" }` and:
```json
"jest": { "preset": "jest-expo", "testMatch": ["**/tests/**/*.test.ts"] }
```
In `app.json` add the router plugin and a scheme:
```json
{ "expo": { "scheme": "foodjournal", "plugins": ["expo-router"] } }
```
Enable Reanimated in `babel.config.js` plugins: `'react-native-reanimated/plugin'`.

- [ ] **Step 4: Verify it boots**

Run: `npx expo start` and confirm Metro bundles with no config errors (Ctrl-C to stop). Run `npm test` — expect "No tests found" (exit 0 acceptable) or a passing empty suite.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "chore: scaffold Expo + TypeScript + Router + Jest"
```

---

### Task 1: Domain types and database schema

**Files:**
- Create: `src/domain/types.ts`, `src/db/schema.ts`, `src/db/database.ts`
- Test: `tests/schema.test.ts`

**Interfaces:**
- Produces:
  - `type Category = 'Ristorante'|'Pizzeria'|'Pub'|'Bar'|'Fast Food'|'Altro'`
  - `interface Place { id:number; name:string; category:Category; address:string|null; city:string|null; avgPrice:number|null; notes:string|null; createdAt:string }`
  - `interface Visit { id:number; placeId:number; date:string; rating:number; spend:number|null; notes:string|null }`
  - `interface Dish { id:number; placeId:number; visitId:number|null; name:string; price:number|null; rating:number|null; notes:string|null }`
  - `interface Media { id:number; placeId:number|null; dishId:number|null; kind:'place_photo'|'menu_photo'|'menu_pdf'|'dish_photo'; path:string }`
  - `SCHEMA_SQL: string` (all CREATE TABLE statements)
  - `getDb(): SQLiteDatabase`, `initDatabase(): Promise<void>`

- [ ] **Step 1: Write the failing test**

```ts
// tests/schema.test.ts
import { SCHEMA_SQL } from '../src/db/schema';
test('schema defines all four tables', () => {
  for (const t of ['places','visits','dishes','media'])
    expect(SCHEMA_SQL).toMatch(new RegExp(`CREATE TABLE IF NOT EXISTS ${t}`));
});
test('visits reference places', () => {
  expect(SCHEMA_SQL).toMatch(/FOREIGN KEY\s*\(place_id\)\s*REFERENCES places/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/schema.test.ts`
Expected: FAIL, cannot find module `../src/db/schema`.

- [ ] **Step 3: Implement types and schema**

Create `src/domain/types.ts` with the interfaces above and `export const CATEGORIES: Category[] = ['Ristorante','Pizzeria','Pub','Bar','Fast Food','Altro'];`

Create `src/db/schema.ts`:
```ts
export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS places (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, category TEXT NOT NULL,
  address TEXT, city TEXT, avg_price REAL, notes TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS visits (
  id INTEGER PRIMARY KEY AUTOINCREMENT, place_id INTEGER NOT NULL, date TEXT NOT NULL,
  rating INTEGER NOT NULL, spend REAL, notes TEXT,
  FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS dishes (
  id INTEGER PRIMARY KEY AUTOINCREMENT, place_id INTEGER NOT NULL, visit_id INTEGER,
  name TEXT NOT NULL, price REAL, rating INTEGER, notes TEXT,
  FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS media (
  id INTEGER PRIMARY KEY AUTOINCREMENT, place_id INTEGER, dish_id INTEGER,
  kind TEXT NOT NULL, path TEXT NOT NULL);
`;
```

Create `src/db/database.ts`:
```ts
import * as SQLite from 'expo-sqlite';
import { SCHEMA_SQL } from './schema';
let db: SQLite.SQLiteDatabase | null = null;
export function getDb() { if (!db) db = SQLite.openDatabaseSync('foodjournal.db'); return db; }
export async function initDatabase() {
  const d = getDb();
  await d.execAsync('PRAGMA foreign_keys = ON;');
  await d.execAsync(SCHEMA_SQL);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/schema.test.ts`
Expected: PASS (both tests).

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add domain types and SQLite schema"
```

---

### Task 2: Places repository (CRUD + filters)

**Files:**
- Create: `src/repositories/places.ts`
- Test: `tests/places.repo.test.ts`

**Interfaces:**
- Consumes: `getDb()` from Task 1, `Place`, `Category`.
- Produces:
  - `createPlace(input: Omit<Place,'id'|'createdAt'>): Promise<number>`
  - `getPlace(id:number): Promise<Place|null>`
  - `updatePlace(id:number, input: Partial<Omit<Place,'id'|'createdAt'>>): Promise<void>`
  - `deletePlace(id:number): Promise<void>`
  - `listPlaces(f?: PlaceFilter): Promise<PlaceWithRating[]>` where
    `interface PlaceFilter { search?:string; category?:Category; city?:string; minRating?:number; minPrice?:number; maxPrice?:number }`
    and `type PlaceWithRating = Place & { avgRating: number|null; visitCount: number }`

Use an in-memory DB for tests: repositories must accept the db via `getDb()`, and the test sets up `SQLite.openDatabaseSync(':memory:')` through a test seam. Add to `database.ts`: `export function __setDbForTests(d: SQLite.SQLiteDatabase){ db = d; }`.

- [ ] **Step 1: Write the failing test**

```ts
// tests/places.repo.test.ts
import * as SQLite from 'expo-sqlite';
import { __setDbForTests } from '../src/db/database';
import { SCHEMA_SQL } from '../src/db/schema';
import { createPlace, getPlace, listPlaces, updatePlace, deletePlace } from '../src/repositories/places';

beforeEach(async () => {
  const d = SQLite.openDatabaseSync(':memory:');
  d.execSync(SCHEMA_SQL); __setDbForTests(d);
});
test('create then read a place', async () => {
  const id = await createPlace({ name:'Da Mario', category:'Pizzeria', address:null, city:'Roma', avgPrice:15, notes:null });
  const p = await getPlace(id);
  expect(p?.name).toBe('Da Mario'); expect(p?.category).toBe('Pizzeria');
});
test('filter by category and city', async () => {
  await createPlace({ name:'A', category:'Bar', address:null, city:'Roma', avgPrice:5, notes:null });
  await createPlace({ name:'B', category:'Pizzeria', address:null, city:'Milano', avgPrice:20, notes:null });
  const r = await listPlaces({ category:'Bar' });
  expect(r.map(p=>p.name)).toEqual(['A']);
});
test('update and delete', async () => {
  const id = await createPlace({ name:'X', category:'Altro', address:null, city:null, avgPrice:null, notes:null });
  await updatePlace(id, { name:'Y' });
  expect((await getPlace(id))?.name).toBe('Y');
  await deletePlace(id);
  expect(await getPlace(id)).toBeNull();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/places.repo.test.ts`
Expected: FAIL, cannot find `../src/repositories/places`.

- [ ] **Step 3: Implement the repository**

Implement `src/repositories/places.ts` using `getDb().getAllAsync/runAsync/getFirstAsync`. `listPlaces` builds a `SELECT p.*, AVG(v.rating) avgRating, COUNT(v.id) visitCount FROM places p LEFT JOIN visits v ON v.place_id=p.id` with a dynamic `WHERE` from the filter (parameterized), `GROUP BY p.id`, plus a `HAVING avgRating >= ?` when `minRating` set. Map snake_case columns to the camelCase `Place` fields.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/places.repo.test.ts`
Expected: PASS (all three).

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add places repository with filters"
```

---

### Task 3: Visits and dishes repositories

**Files:**
- Create: `src/repositories/visits.ts`, `src/repositories/dishes.ts`
- Test: `tests/visits.repo.test.ts`

**Interfaces:**
- Consumes: `getDb()`, `Visit`, `Dish`.
- Produces:
  - visits: `addVisit(v:Omit<Visit,'id'>):Promise<number>`, `listVisits(placeId:number):Promise<Visit[]>` (date desc), `deleteVisit(id:number):Promise<void>`, `avgRating(placeId:number):Promise<number|null>`
  - dishes: `addDish(d:Omit<Dish,'id'>):Promise<number>`, `listDishes(placeId?:number):Promise<Dish[]>`, `updateDish(id:number, d:Partial<Omit<Dish,'id'|'placeId'>>):Promise<void>`, `deleteDish(id:number):Promise<void>`

- [ ] **Step 1: Write the failing test**

```ts
// tests/visits.repo.test.ts
import * as SQLite from 'expo-sqlite';
import { __setDbForTests } from '../src/db/database';
import { SCHEMA_SQL } from '../src/db/schema';
import { createPlace } from '../src/repositories/places';
import { addVisit, listVisits, avgRating } from '../src/repositories/visits';

beforeEach(() => { const d=SQLite.openDatabaseSync(':memory:'); d.execSync(SCHEMA_SQL); __setDbForTests(d); });
test('average rating across visits', async () => {
  const p = await createPlace({ name:'P', category:'Bar', address:null, city:null, avgPrice:null, notes:null });
  await addVisit({ placeId:p, date:'2026-01-01', rating:8, spend:20, notes:null });
  await addVisit({ placeId:p, date:'2026-02-01', rating:6, spend:10, notes:null });
  expect(await avgRating(p)).toBe(7);
  expect((await listVisits(p))[0].date).toBe('2026-02-01'); // desc
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/visits.repo.test.ts`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement both repositories**

Implement with parameterized SQL. `avgRating` returns `SELECT AVG(rating)` or null. `listVisits` orders by `date DESC`. `listDishes` filters by `place_id` when provided else returns all, ordered by `rating DESC NULLS LAST` (emulate with `ORDER BY rating IS NULL, rating DESC`).

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/visits.repo.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add visits and dishes repositories"
```

---

### Task 4: Dashboard stats (pure functions)

**Files:**
- Create: `src/domain/stats.ts`
- Test: `tests/stats.test.ts`

**Interfaces:**
- Consumes: `PlaceWithRating` (Task 2), `Dish` (Task 1).
- Produces:
  - `interface DashboardStats { totalPlaces:number; overallAvgRating:number|null; favoritePlace:{id:number;name:string;avgRating:number}|null; favoriteDish:{id:number;name:string;rating:number}|null; totalSpend:number }`
  - `computeStats(places:PlaceWithRating[], dishes:Dish[], totalSpend:number): DashboardStats`

- [ ] **Step 1: Write the failing test**

```ts
// tests/stats.test.ts
import { computeStats } from '../src/domain/stats';
test('computes favorites and averages', () => {
  const places:any = [
    { id:1, name:'A', avgRating:9, visitCount:2 },
    { id:2, name:'B', avgRating:5, visitCount:1 },
    { id:3, name:'C', avgRating:null, visitCount:0 },
  ];
  const dishes:any = [ { id:1, name:'Carbonara', rating:10 }, { id:2, name:'Cola', rating:4 } ];
  const s = computeStats(places, dishes, 120);
  expect(s.totalPlaces).toBe(3);
  expect(s.overallAvgRating).toBe(7); // (9+5)/2, ignoring null
  expect(s.favoritePlace?.name).toBe('A');
  expect(s.favoriteDish?.name).toBe('Carbonara');
  expect(s.totalSpend).toBe(120);
});
test('handles empty data', () => {
  const s = computeStats([], [], 0);
  expect(s).toEqual({ totalPlaces:0, overallAvgRating:null, favoritePlace:null, favoriteDish:null, totalSpend:0 });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/stats.test.ts`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement computeStats**

Pure function: `totalPlaces = places.length`; `overallAvgRating` = mean of non-null `avgRating` (null if none); `favoritePlace` = max non-null `avgRating`; `favoriteDish` = max non-null `rating`; `totalSpend` passed in. Round averages to 1 decimal.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/stats.test.ts`
Expected: PASS (both).

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add dashboard stats computation"
```

---

### Task 5: Export (JSON + CSV) and import (pure functions)

**Files:**
- Create: `src/domain/export.ts`, `src/domain/import.ts`
- Test: `tests/export.test.ts`, `tests/import.test.ts`

**Interfaces:**
- Consumes: `Place`, `Visit`, `Dish`, `Media`.
- Produces:
  - `interface Backup { version:1; places:Place[]; visits:Visit[]; dishes:Dish[]; media:Media[] }`
  - `toJson(b:Backup): string`
  - `toCsv(b:Backup): string` — one row per visit joined to its place (columns: place_name, category, city, date, rating, spend, avg_price, notes).
  - `parseBackup(json:string): Backup` — throws `Error('Invalid backup')` on bad shape/version.

- [ ] **Step 1: Write the failing tests**

```ts
// tests/export.test.ts
import { toJson, toCsv } from '../src/domain/export';
const b:any = { version:1,
  places:[{ id:1, name:'Da,Mario', category:'Pizzeria', address:null, city:'Roma', avgPrice:15, notes:null, createdAt:'2026-01-01' }],
  visits:[{ id:1, placeId:1, date:'2026-01-02', rating:8, spend:30, notes:null }], dishes:[], media:[] };
test('json round-trips shape', () => { expect(JSON.parse(toJson(b)).places[0].name).toBe('Da,Mario'); });
test('csv has header and escapes commas', () => {
  const csv = toCsv(b);
  expect(csv.split('\n')[0]).toMatch(/place_name,category/);
  expect(csv).toMatch(/"Da,Mario"/);
});
```
```ts
// tests/import.test.ts
import { parseBackup } from '../src/domain/import';
import { toJson } from '../src/domain/export';
const b:any = { version:1, places:[], visits:[], dishes:[], media:[] };
test('parses valid backup', () => { expect(parseBackup(toJson(b)).version).toBe(1); });
test('rejects bad json', () => { expect(()=>parseBackup('{"nope":true}')).toThrow('Invalid backup'); });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/export.test.ts tests/import.test.ts`
Expected: FAIL, modules not found.

- [ ] **Step 3: Implement export/import**

`toJson` = `JSON.stringify(b, null, 2)`. `toCsv` builds a header line then one line per visit; wrap any field containing `,`, `"` or `\n` in quotes and double internal quotes. `parseBackup` JSON.parses, checks `version===1` and that `places/visits/dishes/media` are arrays, else throws `Error('Invalid backup')`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- tests/export.test.ts tests/import.test.ts`
Expected: PASS (all four).

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add JSON/CSV export and JSON import"
```

---

### Task 6: Theme and i18n contexts

**Files:**
- Create: `src/theme/themes.ts`, `src/theme/ThemeContext.tsx`, `src/i18n/strings.ts`, `src/i18n/I18nContext.tsx`
- Test: `tests/i18n.test.ts`

**Interfaces:**
- Produces:
  - `themes.ts`: `interface Palette { bg:string; surface:string; text:string; textMuted:string; primary:string; border:string }`, `dark:Palette`, `light:Palette`.
  - `ThemeContext`: `useTheme(): { palette:Palette; mode:'dark'|'light'; setMode(m):void }` (persist to AsyncStorage key `fj.theme`, default `dark`).
  - `strings.ts`: `type Lang='it'|'en'`, `const DICT: Record<Lang, Record<string,string>>`, `t(lang:Lang, key:string):string` (returns key if missing).
  - `I18nContext`: `useI18n(): { lang:Lang; t(key:string):string; setLang(l):void }` (persist key `fj.lang`).

- [ ] **Step 1: Write the failing test**

```ts
// tests/i18n.test.ts
import { t, DICT } from '../src/i18n/strings';
test('translates known keys in both languages', () => {
  expect(t('it','addPlace')).toBe(DICT.it.addPlace);
  expect(t('en','addPlace')).toBe(DICT.en.addPlace);
});
test('falls back to key when missing', () => { expect(t('it','__missing__')).toBe('__missing__'); });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/i18n.test.ts`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement themes + i18n**

Create palettes (dark: bg `#0E0E10`, surface `#1C1C1F`, text `#FFFFFF`, primary `#FF6B3D`; light mirror). Create `DICT` with at least keys used across screens: `dashboard, places, dishes, settings, addPlace, editPlace, name, category, address, city, avgPrice, notes, date, rating, spend, addVisit, addDish, dishName, price, comments, favoritePlace, favoriteDish, totalPlaces, overallAvg, totalSpend, search, filters, theme, language, exportJson, exportCsv, importJson, dark, light` — each in `it` and `en`. Implement contexts with `useState` + `useEffect` loading/saving AsyncStorage; default lang from `expo-localization` or `it`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/i18n.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add theme and i18n contexts"
```

---

### Task 7: App shell — providers, DB init, tab navigator

**Files:**
- Create: `app/_layout.tsx`, `app/(tabs)/_layout.tsx`, and placeholder screens `app/(tabs)/index.tsx`, `places.tsx`, `dishes.tsx`, `settings.tsx`
- Create reusable: `src/ui/Card.tsx`, `src/ui/RatingBadge.tsx`, `src/ui/StatCard.tsx`

**Interfaces:**
- Consumes: `initDatabase`, `ThemeProvider`, `I18nProvider`.
- Produces: running app with 4 tabs. `RatingBadge({ value:number|null })` colors red→green by value.

- [ ] **Step 1: Implement root layout**

`app/_layout.tsx`: wrap `<Stack>` in `ThemeProvider` and `I18nProvider`; call `initDatabase()` in an effect with a loading gate; set status bar and system UI background from palette.

- [ ] **Step 2: Implement tab layout + placeholders**

`app/(tabs)/_layout.tsx`: `<Tabs>` with four screens using `t('dashboard'|'places'|'dishes'|'settings')` as titles and simple icons. Each placeholder screen renders its title centered using theme palette.

- [ ] **Step 3: Implement reusable UI**

`RatingBadge`: rounded pill; color = interpolate hue from red(#E5484D) at 1 to green(#30A46C) at 10; shows `—` when null. `Card`: surface background, radius 16, padding, subtle border. `StatCard`: label + big value.

- [ ] **Step 4: Verify on emulator**

Run: `npx expo start` → open Android. Confirm 4 tabs render, DB initializes without error (check Metro logs), theme colors applied.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: app shell with providers, DB init, tabs, base UI"
```

---

### Task 8: Media files + pickers

**Files:**
- Create: `src/media/files.ts`, `src/media/pickers.ts`

**Interfaces:**
- Produces:
  - `saveMediaFile(uri:string, ext:string):Promise<string>` — copies into `${documentDirectory}media/`, returns stored path.
  - `deleteMediaFile(path:string):Promise<void>`
  - `pickImage():Promise<string|null>` (camera or library via `expo-image-picker`), `pickPdf():Promise<string|null>` (`expo-document-picker`).

- [ ] **Step 1: Implement files.ts**

Ensure `media/` dir exists (`makeDirectoryAsync intermediates:true`), copy with a uuid filename, return path. `deleteMediaFile` ignores missing files.

- [ ] **Step 2: Implement pickers.ts**

`pickImage`: request permissions, launch library (and expose camera variant); return first asset uri or null. `pickPdf`: `getDocumentAsync({ type:'application/pdf' })`.

- [ ] **Step 3: Verify on emulator**

Temporarily wire a button in Settings to pick an image and log the saved path; confirm the file exists. Remove the temp button after.

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "feat: media file storage and pickers"
```

---

### Task 9: Place form (add/edit) with photo + menu

**Files:**
- Create: `app/place/edit.tsx`
- Modify: `src/repositories/media.ts` (create if absent): `addMedia`, `listMedia(placeId?, dishId?)`, `deleteMedia`.

**Interfaces:**
- Consumes: `createPlace/updatePlace/getPlace`, pickers, media repo.
- Produces: route `place/edit?id=` (omit id = create). On save, writes place + attached media, navigates back.

- [ ] **Step 1: Implement media repository**

CRUD over `media` table mapping kind/path/place_id/dish_id.

- [ ] **Step 2: Build the form**

Controlled inputs: name (required), category (segmented control from `CATEGORIES`), address, city, avgPrice (numeric), notes (multiline). Buttons: add place photo (`pickImage`), add menu photo (`pickImage`), add menu PDF (`pickPdf`); show thumbnails/filenames of attached media with remove.

- [ ] **Step 3: Wire save/edit**

Create vs update by presence of `id`. Persist media rows with correct `kind`. Validate name non-empty; show inline error otherwise.

- [ ] **Step 4: Verify on emulator**

Create a place with a photo and a PDF menu; reopen in edit mode and confirm fields + media prefill.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: place add/edit form with media"
```

---

### Task 10: Places list with search and filters

**Files:**
- Modify: `app/(tabs)/places.tsx`
- Create: `src/ui/FilterBar.tsx`

**Interfaces:**
- Consumes: `listPlaces(filter)`, `RatingBadge`, `Card`.
- Produces: large photo cards, tap → `place/[id]`, FAB → `place/edit`.

- [ ] **Step 1: Build the card list**

`FlatList` of large cards: place photo as background (fallback surface), name, category, city, `RatingBadge` with `avgRating`. Reload with `useFocusEffect`.

- [ ] **Step 2: Build FilterBar**

Search TextInput; filter chips for category; inputs/sliders for min rating, price range; city picker (distinct cities from data). Emits a `PlaceFilter`; list re-queries on change.

- [ ] **Step 3: Add FAB**

Floating button navigates to `place/edit` (create).

- [ ] **Step 4: Verify on emulator**

Add several places; confirm search, category, city, rating and price filters each narrow the list correctly.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: places list with search and filters"
```

---

### Task 11: Place detail — gallery, visits, dishes, menu

**Files:**
- Create: `app/place/[id].tsx`

**Interfaces:**
- Consumes: `getPlace`, `listVisits`, `listDishes`, `listMedia`, `avgRating`, `deletePlace`.
- Produces: detail screen with actions to add visit/dish and edit/delete place.

- [ ] **Step 1: Build header + gallery**

Show name, category, city, `RatingBadge` with `avgRating`, and a horizontal image gallery from place/dish photos.

- [ ] **Step 2: Sections**

Visit history (date, rating, spend, notes, delete), dishes tried (name, rating, price), menu (photos + a "view PDF" that opens the PDF). Buttons: "Aggiungi visita" → `visit/edit?placeId=`, "Aggiungi piatto" → `dish/edit?placeId=`, edit → `place/edit?id=`, delete with confirm.

- [ ] **Step 3: Verify on emulator**

Open a place, confirm all sections populate; open the PDF menu; delete a visit and see avg rating update.

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "feat: place detail with gallery, visits, dishes, menu"
```

---

### Task 12: Visit form and Dish form

**Files:**
- Create: `app/visit/edit.tsx`, `app/dish/edit.tsx`

**Interfaces:**
- Consumes: `addVisit/deleteVisit`, `addDish/updateDish`, pickers, media repo.
- Produces: routes `visit/edit?placeId=` and `dish/edit?placeId=&id=`.

- [ ] **Step 1: Visit form**

Date picker (default today), rating selector 1..10, spend (numeric), notes. Save → `addVisit`, navigate back.

- [ ] **Step 2: Dish form**

Name (required), price, rating 1..10, comments, optional photo via `pickImage` (stored as `dish_photo` media). Create vs edit by `id`.

- [ ] **Step 3: Verify on emulator**

Add a visit and a dish with a photo to a place; confirm they appear in detail and influence stats.

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "feat: visit and dish forms"
```

---

### Task 13: Global dishes tab

**Files:**
- Modify: `app/(tabs)/dishes.tsx`

**Interfaces:**
- Consumes: `listDishes()` (all), `RatingBadge`.
- Produces: global list of dishes with photo, name, rating, price; sort by rating desc; tap opens owning place detail.

- [ ] **Step 1: Build list + sort**

`FlatList` of dish cards ordered by rating desc; each shows photo thumbnail, name, `RatingBadge`, price, and place name.

- [ ] **Step 2: Verify on emulator**

Confirm dishes across multiple places all appear, highest rating first.

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: global dishes tab"
```

---

### Task 14: Dashboard screen

**Files:**
- Modify: `app/(tabs)/index.tsx`
- Add helper: `getTotalSpend():Promise<number>` in `src/repositories/visits.ts`.

**Interfaces:**
- Consumes: `listPlaces()`, `listDishes()`, `getTotalSpend()`, `computeStats`, `StatCard`.
- Produces: dashboard cards for total places, overall avg rating, favorite place, favorite dish, total spend.

- [ ] **Step 1: Wire data + compute**

On focus, load places+dishes+totalSpend, call `computeStats`, render `StatCard`s. Favorite place/dish cards are tappable to their detail/place.

- [ ] **Step 2: Verify on emulator**

Confirm each stat matches the seeded data; empty state shows zeros/placeholders gracefully.

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: dashboard screen with stats"
```

---

### Task 15: Settings — theme, language, backup/export/import

**Files:**
- Modify: `app/(tabs)/settings.tsx`
- Add: `src/repositories/backup.ts` — `loadBackup():Promise<Backup>` (reads all tables), `restoreBackup(b:Backup):Promise<void>` (replace-all in a transaction).

**Interfaces:**
- Consumes: `useTheme`, `useI18n`, `toJson`, `toCsv`, `parseBackup`, `expo-file-system`, `expo-sharing`, `pickPdf`-style document picker for JSON.
- Produces: theme toggle, language switch, export JSON, export CSV, import JSON.

- [ ] **Step 1: Theme + language controls**

Segmented controls: dark/light (`setMode`), IT/EN (`setLang`).

- [ ] **Step 2: Export**

`loadBackup` → write `toJson`/`toCsv` to a cache file → `Sharing.shareAsync`. Filenames `foodjournal-YYYYMMDD.json` / `.csv`.

- [ ] **Step 3: Import**

Pick a `.json` document → read text → `parseBackup` → confirm dialog → `restoreBackup` in a transaction → toast + refresh. On parse error show an alert.

- [ ] **Step 4: Verify on emulator**

Export JSON and CSV (confirm share sheet + file contents), then wipe and import JSON to confirm data restores.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: settings with theme, language, backup export/import"
```

---

## Self-Review

**Spec coverage:**
- Add place with all fields → Task 9. Category enum → Tasks 1/9. Photo + menu photo/PDF → Tasks 8/9.
- Place detail (gallery, visit history, avg rating, dishes, notes) → Task 11. Multiple visits → Tasks 3/12.
- Dishes tried (name, price, rating, photo, comments) → Tasks 3/12; global list → Task 13.
- Dashboard (total places, overall avg, favorite place, favorite dish, total spend) → Tasks 4/14.
- Search & filters (rating, category, city, price) → Tasks 2/10.
- Full offline local storage → Tasks 1–3 (SQLite), 8 (files).
- Backup/export JSON+CSV, import JSON → Tasks 5/15.
- Modern minimalist design, dark/light theme, big photo cards, rating badge, animations → Tasks 6/7/10; Reanimated enabled in Task 0.
- Bilingual IT/EN with switch → Tasks 6/15.

**Placeholder scan:** No TBD/TODO; UI tasks specify concrete widgets and data sources. Full code given for all unit-tested data-layer tasks; UI tasks are described at widget granularity (verified manually on emulator) since RN screen rendering is not unit-tested here.

**Type consistency:** `Place/Visit/Dish/Media` defined in Task 1 and reused verbatim. `PlaceWithRating`/`PlaceFilter` from Task 2 consumed in Tasks 4/10/14. `Backup` from Task 5 consumed in Task 15. `RatingBadge(value)`, `computeStats`, `avgRating`, `getTotalSpend` names consistent across tasks.

**Scope:** Single app, one coherent plan; data layer is TDD, UI is incremental with manual verification checkpoints.
