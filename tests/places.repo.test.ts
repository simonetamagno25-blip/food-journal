import * as SQLite from 'expo-sqlite';
import { __setDbForTests } from '../src/db/database';
import { SCHEMA_SQL } from '../src/db/schema';
import {
  createPlace,
  getPlace,
  listCities,
  listPlaces,
  updatePlace,
  deletePlace,
  setPlaceTags,
  getPlaceTags,
  listAllTags,
} from '../src/repositories/places';
import { addVisit } from '../src/repositories/visits';

beforeEach(() => {
  const d = SQLite.openDatabaseSync(':memory:');
  d.execSync(SCHEMA_SQL);
  __setDbForTests(d);
});

test('create then read a place', async () => {
  const id = await createPlace({
    name: 'Da Mario',
    category: 'Pizzeria',
    address: null,
    city: 'Roma',
    notes: null,
    toTry: false,
    favorite: false,
  });
  const p = await getPlace(id);
  expect(p?.name).toBe('Da Mario');
  expect(p?.category).toBe('Pizzeria');
});

test('filter by category', async () => {
  await createPlace({
    name: 'A',
    category: 'Bar',
    address: null,
    city: 'Roma',
    notes: null,
    toTry: false,
    favorite: false,
  });
  await createPlace({
    name: 'B',
    category: 'Pizzeria',
    address: null,
    city: 'Milano',
    notes: null,
    toTry: false,
    favorite: false,
  });
  const r = await listPlaces({ category: 'Bar' });
  expect(r.map((p) => p.name)).toEqual(['A']);
});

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

const base = {
  name: 'P', category: 'Bar', address: null, city: null, notes: null,
  toTry: false, favorite: false,
};

test('blacklisted is stored, filterable and toggleable', async () => {
  const good = await createPlace({ ...base, name: 'Buono' });
  const bad = await createPlace({ ...base, name: 'MaiPiu', blacklisted: true });
  expect((await getPlace(bad))?.blacklisted).toBe(true);
  expect((await getPlace(good))?.blacklisted).toBe(false);
  expect((await listPlaces({ blacklisted: true })).map((p) => p.name)).toEqual([
    'MaiPiu',
  ]);
  await updatePlace(good, { blacklisted: true });
  expect((await getPlace(good))?.blacklisted).toBe(true);
});

test('tags round-trip: set, replace, read back', async () => {
  const id = await createPlace({ ...base, name: 'Tagged' });
  await setPlaceTags(id, ['romantico', 'vegano']);
  expect(await getPlaceTags(id)).toEqual(['romantico', 'vegano']);
  await setPlaceTags(id, ['petfriendly']);
  expect(await getPlaceTags(id)).toEqual(['petfriendly']);
});

test('setPlaceTags normalizes: trims, lowercases, dedupes, drops empty', async () => {
  const id = await createPlace({ ...base, name: 'Norm' });
  await setPlaceTags(id, ['  Romantico ', 'romantico', '', '#Vegano']);
  expect(await getPlaceTags(id)).toEqual(['romantico', 'vegano']);
});

test('listAllTags returns distinct sorted tags across places', async () => {
  const a = await createPlace({ ...base, name: 'A' });
  const b = await createPlace({ ...base, name: 'B' });
  await setPlaceTags(a, ['vegano', 'romantico']);
  await setPlaceTags(b, ['vegano', 'pranzodilavoro']);
  expect(await listAllTags()).toEqual(['pranzodilavoro', 'romantico', 'vegano']);
});

test('listPlaces filters by tag and includes tags', async () => {
  const a = await createPlace({ ...base, name: 'Rom' });
  const b = await createPlace({ ...base, name: 'Veg' });
  await setPlaceTags(a, ['romantico']);
  await setPlaceTags(b, ['vegano']);
  const r = await listPlaces({ tag: 'romantico' });
  expect(r.map((p) => p.name)).toEqual(['Rom']);
  expect(r[0].tags).toEqual(['romantico']);
});

test('deletePlace removes its tags', async () => {
  const id = await createPlace({ ...base, name: 'Gone' });
  await setPlaceTags(id, ['vegano']);
  await deletePlace(id);
  expect(await listAllTags()).toEqual([]);
});

test('listCities dedupes cities case-insensitively', async () => {
  await createPlace({ ...base, name: 'A', city: 'Pordenone' });
  await createPlace({ ...base, name: 'B', city: 'pordenone' });
  await createPlace({ ...base, name: 'C', city: 'Udine' });
  expect(await listCities()).toEqual(['Pordenone', 'Udine']);
});

test('city filter matches case-insensitively', async () => {
  await createPlace({ ...base, name: 'A', city: 'Pordenone' });
  await createPlace({ ...base, name: 'B', city: 'pordenone' });
  const r = await listPlaces({ city: 'Pordenone' });
  expect(r.map((p) => p.name).sort()).toEqual(['A', 'B']);
});

test('listPlaces sorts alphabetically and by rating', async () => {
  await createPlace({ ...base, name: 'Beta' });
  const a = await createPlace({ ...base, name: 'alfa' });
  const c = await createPlace({ ...base, name: 'Gamma' });
  // ratings: Gamma 9, alfa 7, Beta none
  await addVisit({ placeId: c, date: '2026-01-01', rating: 9, spend: null, notes: null });
  await addVisit({ placeId: a, date: '2026-01-02', rating: 7, spend: null, notes: null });

  const alpha = await listPlaces({}, 'alpha');
  expect(alpha.map((p) => p.name)).toEqual(['alfa', 'Beta', 'Gamma']);

  const byRating = await listPlaces({}, 'rating');
  expect(byRating.map((p) => p.name)).toEqual(['Gamma', 'alfa', 'Beta']);
});

test('currency is stored, defaults to null, and is updatable', async () => {
  const withCur = await createPlace({ ...base, name: 'Londra', currency: '£' });
  const noCur = await createPlace({ ...base, name: 'Roma' });
  expect((await getPlace(withCur))?.currency).toBe('£');
  expect((await getPlace(noCur))?.currency).toBeNull();
  const listed = await listPlaces();
  expect(listed.find((p) => p.name === 'Londra')?.currency).toBe('£');
  await updatePlace(noCur, { currency: '$' });
  expect((await getPlace(noCur))?.currency).toBe('$');
});

test('update and delete', async () => {
  const id = await createPlace({
    name: 'X',
    category: 'Altro',
    address: null,
    city: null,
    notes: null,
    toTry: false,
    favorite: false,
  });
  await updatePlace(id, { name: 'Y' });
  expect((await getPlace(id))?.name).toBe('Y');
  await deletePlace(id);
  expect(await getPlace(id)).toBeNull();
});
