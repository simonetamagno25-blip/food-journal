import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { addCategory, getCategories } from '../../src/domain/categories';
import { normalizeCity } from '../../src/domain/city';
import { localYMD } from '../../src/domain/dates';
import { extractReceiptTotal } from '../../src/domain/receipt';
import { Category, Media, MediaKind, VisitKind, VISIT_KINDS } from '../../src/domain/types';
import { useI18n } from '../../src/i18n/I18nContext';
import { usePrefs } from '../../src/prefs/PrefsContext';
import { deleteMediaFile } from '../../src/media/files';
import { pickReceiptImage, recognizeTextFromImage } from '../../src/media/ocr';
import { pickImage, pickPdf } from '../../src/media/pickers';
import { addDish } from '../../src/repositories/dishes';
import { addMedia, deleteMedia, listMedia } from '../../src/repositories/media';
import {
  createPlace,
  getPlace,
  getPlaceTags,
  setPlaceTags,
  updatePlace,
} from '../../src/repositories/places';
import { addVisit, listVisits } from '../../src/repositories/visits';
import { useTheme } from '../../src/theme/ThemeContext';
import { CURRENCIES, Currency } from '../../src/prefs/prefs';
import { Button, Dropdown, Field, Segmented } from '../../src/ui/Controls';
import { DateField } from '../../src/ui/DateField';
import { RatingSlider } from '../../src/ui/RatingSlider';

type PendingMedia = { kind: MediaKind; path: string; existingId?: number };

export default function PlaceEdit() {
  const { palette } = useTheme();
  const { t } = useI18n();
  const { currency, defaultCategory } = usePrefs();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id ? Number(params.id) : undefined;
  const isNew = id == null;

  const [name, setName] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [category, setCategory] = useState<Category>(defaultCategory);
  const [addingCat, setAddingCat] = useState(false);
  const [newCat, setNewCat] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [notes, setNotes] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [toTry, setToTry] = useState(false);
  // Per-place currency; defaults to the app-wide currency (null = follow it).
  const [placeCurrency, setPlaceCurrency] = useState<Currency>(currency);
  // First-visit fields (create mode only)
  const [rating, setRating] = useState<number>(8);
  const [visitKind, setVisitKind] = useState<VisitKind>('dinein');
  const [date, setDate] = useState(localYMD(new Date()));
  const [pricePaid, setPricePaid] = useState('');
  // Optional first dish (create mode only)
  const [dishName, setDishName] = useState('');
  const [dishPrice, setDishPrice] = useState('');
  const [dishRating, setDishRating] = useState<number>(8);
  const [media, setMedia] = useState<PendingMedia[]>([]);
  const [removedIds, setRemovedIds] = useState<number[]>([]);
  const [error, setError] = useState<string | undefined>();
  // How many visits the place already has (0 for a new place). When 0 and the
  // place is not "to try", we let the user record its first visit + rating.
  const [visitCount, setVisitCount] = useState(0);

  // First-visit fields (rating, type, price, first dish) show whenever the
  // place is marked as visited but has none recorded yet — on create, and also
  // when editing a place that was "to try" and is now being un-flagged.
  const showFirstVisit = !toTry && visitCount === 0;

  useEffect(() => {
    getCategories().then(setCategories);
  }, []);

  useEffect(() => {
    if (id == null) return;
    (async () => {
      const p = await getPlace(id);
      if (!p) return;
      setName(p.name);
      setCategory(p.category);
      setAddress(p.address ?? '');
      setCity(p.city ?? '');
      setNotes(p.notes ?? '');
      setTagsText((await getPlaceTags(id)).join(', '));
      setToTry(p.toTry);
      setPlaceCurrency((p.currency as Currency) ?? currency);
      setVisitCount((await listVisits(id)).length);
      const existing = await listMedia({ placeId: id });
      setMedia(
        existing
          .filter((m) => m.kind !== 'dish_photo')
          .map((m: Media) => ({ kind: m.kind, path: m.path, existingId: m.id }))
      );
    })();
  }, [id]);

  const confirmNewCategory = async () => {
    const clean = newCat.trim();
    if (!clean) return;
    const list = await addCategory(clean);
    setCategories(list);
    setCategory(clean);
    setNewCat('');
    setAddingCat(false);
  };

  const addPhoto = async (kind: MediaKind) => {
    const path = kind === 'menu_pdf' ? await pickPdf() : await pickImage();
    if (path) setMedia((m) => [...m, { kind, path }]);
  };

  const runReceiptScan = async (source: 'camera' | 'library') => {
    const uri = await pickReceiptImage(source);
    if (!uri) return;
    const text = await recognizeTextFromImage(uri);
    if (text == null) {
      Alert.alert(t('readReceipt'), t('receiptUnavailable'));
      return;
    }
    const total = extractReceiptTotal(text);
    if (total == null) {
      Alert.alert(t('readReceipt'), t('receiptNoTotal'));
      return;
    }
    setPricePaid(String(total));
  };

  const scanReceipt = () => {
    Alert.alert(t('readReceipt'), undefined, [
      { text: t('fromCamera'), onPress: () => runReceiptScan('camera') },
      { text: t('fromGallery'), onPress: () => runReceiptScan('library') },
      { text: t('cancel'), style: 'cancel' },
    ]);
  };

  const removeMedia = (idx: number) => {
    const item = media[idx];
    if (item.existingId != null) setRemovedIds((r) => [...r, item.existingId!]);
    else deleteMediaFile(item.path);
    setMedia((m) => m.filter((_, i) => i !== idx));
  };

  const save = async () => {
    if (!name.trim()) {
      setError(t('required'));
      return;
    }
    const input = {
      name: name.trim(),
      category,
      address: address.trim() || null,
      city: normalizeCity(city),
      notes: notes.trim() || null,
      // Store null when it matches the app-wide currency, so the place keeps
      // following the Settings currency; store a symbol only when it differs.
      currency: placeCurrency === currency ? null : placeCurrency,
    };

    let placeId: number;
    if (isNew) {
      placeId = await createPlace({ ...input, toTry, favorite: false });
    } else {
      placeId = id!;
      await updatePlace(id!, { ...input, toTry });
    }

    // Record the first visit + optional first dish when the place is marked as
    // visited but has none yet. Covers both create and un-flagging a place that
    // was previously "to try" during edit. A "to try" place records nothing.
    if (showFirstVisit) {
      const spendNum = pricePaid.trim()
        ? Number(pricePaid.replace(',', '.'))
        : null;
      const visitId = await addVisit({
        placeId,
        date: date.trim() || localYMD(new Date()),
        rating,
        spend: spendNum != null && !isNaN(spendNum) ? spendNum : null,
        notes: null,
        kind: visitKind,
      });
      if (dishName.trim()) {
        const priceNum = dishPrice.trim()
          ? Number(dishPrice.replace(',', '.'))
          : null;
        await addDish({
          placeId,
          visitId,
          name: dishName.trim(),
          price: priceNum != null && !isNaN(priceNum) ? priceNum : null,
          rating: dishRating,
          notes: null,
        });
      }
    }
    await setPlaceTags(placeId, tagsText.split(','));

    for (const rid of removedIds) await deleteMedia(rid);
    for (const m of media) {
      if (m.existingId == null) {
        await addMedia({ placeId, dishId: null, kind: m.kind, path: m.path });
      }
    }
    router.back();
  };

  return (
    <ScrollView
      style={{ backgroundColor: palette.bg }}
      contentContainerStyle={styles.content}
    >
      <Stack.Screen options={{ title: isNew ? t('addPlace') : t('editPlace') }} />

      <Field
        label={t('name')}
        value={name}
        onChangeText={(v) => {
          setName(v);
          setError(undefined);
        }}
        error={error}
      />

      <Text style={[styles.label, { color: palette.textMuted }]}>{t('category')}</Text>
      <Segmented options={categories} value={category} onChange={setCategory} />
      {addingCat ? (
        <View style={styles.addCatRow}>
          <View style={{ flex: 1 }}>
            <Field
              label=""
              value={newCat}
              onChangeText={setNewCat}
              placeholder={t('newCategory')}
            />
          </View>
          <Button title={t('add')} onPress={confirmNewCategory} />
        </View>
      ) : (
        <Pressable onPress={() => setAddingCat(true)} style={styles.addCatBtn}>
          <Ionicons name="add-circle-outline" size={18} color={palette.primary} />
          <Text style={{ color: palette.primary, fontWeight: '600' }}>
            {t('addCategory')}
          </Text>
        </Pressable>
      )}
      <View style={{ height: 14 }} />

      <Field label={t('address')} value={address} onChangeText={setAddress} />
      <Field label={t('city')} value={city} onChangeText={setCity} />

      <Dropdown<Currency>
        label={t('currency')}
        value={placeCurrency}
        options={CURRENCIES as unknown as Currency[]}
        labelOf={(c) => c}
        onChange={setPlaceCurrency}
      />
      <View style={{ height: 14 }} />

      <View style={styles.switchRow}>
        <Text style={[styles.label, { color: palette.textMuted }]}>
          {t('toTry')}
        </Text>
        <Switch
          value={toTry}
          onValueChange={setToTry}
          trackColor={{ true: palette.primary }}
        />
      </View>

      {showFirstVisit && (
        <>
          <Text style={[styles.label, { color: palette.textMuted }]}>
            {t('visitType')}
          </Text>
          <Segmented<VisitKind>
            options={VISIT_KINDS}
            value={visitKind}
            onChange={setVisitKind}
            labelOf={(k) => t(k)}
          />
          <View style={{ height: 12 }} />
          <Text style={[styles.subLabel, { color: palette.textMuted }]}>
            {t('placeRating')}
          </Text>
          <RatingSlider value={rating} onChange={setRating} />
          <View style={{ height: 12 }} />
          <DateField label={t('date')} value={date} onChange={setDate} />
          <Field
            label={t('pricePaid')}
            value={pricePaid}
            onChangeText={setPricePaid}
            keyboardType="numeric"
            placeholder={placeCurrency}
          />
          <Text style={[styles.hint, { color: palette.textMuted }]}>
            {t('totalPriceHint')}
          </Text>
          <Button
            title={`🧾 ${t('readReceipt')}`}
            variant="ghost"
            onPress={scanReceipt}
          />
          <View style={{ height: 8 }} />

          <Text style={[styles.label, { color: palette.textMuted }]}>
            {t('firstDish')}
          </Text>
          <Field
            label={t('dishName')}
            value={dishName}
            onChangeText={setDishName}
          />
          {dishName.trim() ? (
            <>
              <Field
                label={t('dishPrice')}
                value={dishPrice}
                onChangeText={setDishPrice}
                keyboardType="numeric"
                placeholder={placeCurrency}
              />
              <Text style={[styles.subLabel, { color: palette.textMuted }]}>
                {t('rating')}
              </Text>
              <RatingSlider value={dishRating} onChange={setDishRating} />
              <View style={{ height: 12 }} />
            </>
          ) : null}
        </>
      )}

      <Field
        label={t('tags')}
        value={tagsText}
        onChangeText={setTagsText}
        placeholder={t('tagsPlaceholder')}
      />
      <Field label={t('notes')} value={notes} onChangeText={setNotes} multiline />

      <Text style={[styles.label, { color: palette.textMuted }]}>
        {t('photo')} / {t('menu')}
      </Text>
      <View style={styles.mediaRow}>
        {media.map((m, i) => (
          <View key={i} style={styles.thumbWrap}>
            {m.kind === 'menu_pdf' ? (
              <View style={[styles.thumb, { backgroundColor: palette.surfaceAlt }]}>
                <Ionicons name="document-text" size={26} color={palette.text} />
                <Text style={{ color: palette.textMuted, fontSize: 10 }}>PDF</Text>
              </View>
            ) : (
              <Image source={{ uri: m.path }} style={styles.thumb} />
            )}
            <Pressable
              style={[styles.remove, { backgroundColor: palette.danger }]}
              onPress={() => removeMedia(i)}
            >
              <Ionicons name="close" size={14} color="#fff" />
            </Pressable>
          </View>
        ))}
      </View>
      <View style={styles.addRow}>
        <Button title={t('addPhoto')} variant="ghost" onPress={() => addPhoto('place_photo')} />
        <Button title={t('addMenuPhoto')} variant="ghost" onPress={() => addPhoto('menu_photo')} />
        <Button title={t('addMenuPdf')} variant="ghost" onPress={() => addPhoto('menu_pdf')} />
      </View>

      <View style={{ height: 16 }} />
      <Button title={t('save')} onPress={save} />
      <View style={{ height: 8 }} />
      <Button title={t('cancel')} variant="ghost" onPress={() => router.back()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 6, marginTop: 4 },
  subLabel: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  hint: { fontSize: 11, marginTop: -4, marginBottom: 6 },
  addCatRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 8 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  addCatBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  mediaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 10 },
  thumbWrap: { position: 'relative' },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  remove: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
