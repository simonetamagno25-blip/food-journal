# Theme Tint + Lightweight Features — Design

Date: 2026-07-01
Status: approved by user (verbal, "fai tutto")

## Goal

Make the app visibly more colorful via a user-picked hue that tints the whole
theme, selected with a circular hue wheel. Add four lightweight features:
"to try" list, favorites, weighted random place suggester, automatic backups.

Hard constraint: the app must keep working as a standalone Android APK — new
dependencies must be pure JS or part of the Expo SDK.

## 1. Tinted theme + hue wheel

**Model change.** The persisted personalization unit becomes a **hue** (integer
0–359) instead of a hex accent color.

- `src/theme/themes.ts`: replace static `dark`/`light` palettes + `ACCENT_PRESETS`
  with `buildPalette(mode: ThemeMode, hue: number): Palette`. All palette slots
  derive from the hue via HSL:
  - dark: bg ≈ `hsl(hue, 22%, 8%)`, surface ≈ `hsl(hue, 18%, 13%)`, surfaceAlt ≈
    `hsl(hue, 16%, 17%)`, border ≈ `hsl(hue, 14%, 23%)`, textMuted ≈
    `hsl(hue, 8%, 64%)`, text `#FFFFFF`, primary ≈ `hsl(hue, 85%, 58%)`.
  - light: bg ≈ `hsl(hue, 40%, 97%)`, surface `#FFFFFF`, surfaceAlt ≈
    `hsl(hue, 30%, 94%)`, border ≈ `hsl(hue, 20%, 88%)`, textMuted ≈
    `hsl(hue, 10%, 44%)`, text ≈ `hsl(hue, 25%, 9%)`, primary ≈
    `hsl(hue, 80%, 50%)`.
  - `danger` stays fixed (`#E5484D`); `primaryText` stays white.
  - Exact S/L values may be tuned during implementation for readability; the
    invariant is: user controls hue only, the app guarantees contrast.
- `HUE_PRESETS: number[]` replaces `ACCENT_PRESETS` (same 10 tints converted to
  hues; slate preset becomes hue with 0 saturation handled as a special
  "neutral" preset value `-1` → saturation forced to 0, reproducing today's
  neutral look).
- `ThemeContext`: store `hue` under AsyncStorage key `fj.hue`. Migration: if
  `fj.hue` missing but legacy `fj.accent` (hex) exists, convert hex → hue,
  save, and remove the old key. Context value: `{ palette, mode, setMode, hue,
  setHue }`. All screens keep consuming `palette` — no per-screen changes
  needed beyond Settings.

**Settings UI.** Replace the swatch row with:
- A hue wheel from **`reanimated-color-picker`** (pure JS on top of
  react-native-reanimated + react-native-gesture-handler, both Expo-compatible
  → APK-safe). Configure it as hue-ring only; thumb drag updates `hue` live.
- Below the wheel, a row of small preset dots (`HUE_PRESETS`) as quick picks,
  including the neutral one.

Install with `--legacy-peer-deps`; verify `react-native-gesture-handler` is
present (expo-router dependency) and add it via `expo install` if not.

## 2. "To try" list + favorites

**DB migrations.** Introduce a `PRAGMA user_version`-based migration runner in
`src/db/database.ts` (schema stays the source of truth for fresh installs;
migrations upgrade existing DBs):
- v1: `ALTER TABLE places ADD COLUMN to_try INTEGER NOT NULL DEFAULT 0;`
      `ALTER TABLE places ADD COLUMN favorite INTEGER NOT NULL DEFAULT 0;`
- `SCHEMA_SQL` gains the same columns for fresh installs; after running
  `SCHEMA_SQL`, `user_version` is set to the latest version.

**Domain.** `Place` gains `toTry: boolean` and `favorite: boolean`.
`PlaceFilter` gains `toTry?: boolean` and `favorite?: boolean`.

**Behavior.**
- Place form: "Da provare" switch.
- Place cards + place detail: star toggle (favorite); "Da provare" badge on
  cards of to-try places.
- Places tab: two quick filter chips — "⭐ Preferiti", "Da provare".
- Recording a visit for a to-try place clears `to_try` automatically (in the
  visit repository, same transaction).
- Export (JSON + CSV) and import include the new fields; importing an old
  backup without them defaults both to false.

## 3. "Dove andiamo stasera?" (random suggester)

- Pure function `src/domain/suggest.ts`:
  `pickRandomPlace(places: PlaceWithRating[], rng?: () => number): PlaceWithRating | null`.
  Weight = `avgRating` when present, `6` for unrated/to-try places (new places
  get a fair chance). Returns null on empty input.
- Dashboard gains a card/button "Dove andiamo stasera?" opening a modal:
  optional category and city dropdowns (reusing existing filter data sources),
  "Pesca!" button, result shows the place (name, category, city, rating badge)
  with "Apri scheda" (navigates to place detail) and "Ripesca".
- i18n: new strings in IT and EN.

## 4. Automatic backups

- `src/repositories/autoBackup.ts`: `runAutoBackup()` called on app start after
  `initDatabase()` (fire-and-forget, errors swallowed with console.warn):
  - Skips if a backup was already made today (derived from newest file name).
  - Writes `toJson(loadBackup())` to
    `<documentDirectory>backups/auto-YYYYMMDD.json` (expo-file-system/legacy).
  - Keeps the 5 most recent files, deletes older ones.
- Data Management sheet: show "Ultimo backup automatico: <data>" and a button
  to share the latest auto-backup (reuses the existing share flow). Restoring
  uses the existing JSON import.

## 5. Testing & verification

Jest (node:sqlite mock as today):
- palette derivation: hue → palette slots change, contrast invariants
  (dark bg stays dark, light bg stays light), neutral preset, hex→hue migration
  helper.
- DB migration: fresh DB gets columns; existing v0 DB upgraded, data preserved.
- to_try cleared on first visit; filters by favorite/toTry.
- suggester: weighting (seeded rng), empty list, unrated default weight.
- auto-backup: once-per-day skip and 5-file rotation (file system mocked).
- export/import round-trip with new fields + legacy import defaults.

Final verification: `npx tsc --noEmit`, full Jest suite, `npx expo export`
(Android bundle builds → APK constraint holds).

## Out of scope

Per-category colors, HSV saturation/lightness controls, cloud sync, maps,
configurable backup cadence.
