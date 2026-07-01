import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CATEGORIES, Category, Media, MediaKind } from '../../src/domain/types';
import { useI18n } from '../../src/i18n/I18nContext';
import { deleteMediaFile } from '../../src/media/files';
import { pickImage, pickPdf } from '../../src/media/pickers';
import {
  addMedia,
  deleteMedia,
  listMedia,
} from '../../src/repositories/media';
import {
  createPlace,
  getPlace,
  updatePlace,
} from '../../src/repositories/places';
import { useTheme } from '../../src/theme/ThemeContext';
import { Button, Field, Segmented } from '../../src/ui/Controls';

type PendingMedia = { kind: MediaKind; path: string; existingId?: number };

export default function PlaceEdit() {
  const { palette } = useTheme();
  const { t } = useI18n();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id ? Number(params.id) : undefined;

  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('Ristorante');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [avgPrice, setAvgPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [media, setMedia] = useState<PendingMedia[]>([]);
  const [removedIds, setRemovedIds] = useState<number[]>([]);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    if (id == null) return;
    (async () => {
      const p = await getPlace(id);
      if (!p) return;
      setName(p.name);
      setCategory(p.category);
      setAddress(p.address ?? '');
      setCity(p.city ?? '');
      setAvgPrice(p.avgPrice != null ? String(p.avgPrice) : '');
      setNotes(p.notes ?? '');
      const existing = await listMedia({ placeId: id });
      setMedia(
        existing
          .filter((m) => m.kind !== 'dish_photo')
          .map((m: Media) => ({ kind: m.kind, path: m.path, existingId: m.id }))
      );
    })();
  }, [id]);

  const addPhoto = async (kind: MediaKind) => {
    const path = kind === 'menu_pdf' ? await pickPdf() : await pickImage();
    if (path) setMedia((m) => [...m, { kind, path }]);
  };

  const removeMedia = (idx: number) => {
    const item = media[idx];
    if (item.existingId != null) setRemovedIds((r) => [...r, item.existingId!]);
    if (item.existingId == null) deleteMediaFile(item.path);
    setMedia((m) => m.filter((_, i) => i !== idx));
  };

  const save = async () => {
    if (!name.trim()) {
      setError(t('required'));
      return;
    }
    const priceNum = avgPrice.trim() ? Number(avgPrice.replace(',', '.')) : null;
    const input = {
      name: name.trim(),
      category,
      address: address.trim() || null,
      city: city.trim() || null,
      avgPrice: priceNum != null && !isNaN(priceNum) ? priceNum : null,
      notes: notes.trim() || null,
    };

    let placeId: number;
    if (id == null) {
      placeId = await createPlace(input);
    } else {
      placeId = id;
      await updatePlace(id, input);
    }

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
      <Stack.Screen
        options={{ title: id == null ? t('addPlace') : t('editPlace') }}
      />

      <Field
        label={t('name')}
        value={name}
        onChangeText={(v) => {
          setName(v);
          setError(undefined);
        }}
        error={error}
      />

      <Text style={[styles.label, { color: palette.textMuted }]}>
        {t('category')}
      </Text>
      <Segmented
        options={CATEGORIES}
        value={category}
        onChange={setCategory}
      />
      <View style={{ height: 14 }} />

      <Field label={t('address')} value={address} onChangeText={setAddress} />
      <Field label={t('city')} value={city} onChangeText={setCity} />
      <Field
        label={t('avgPrice')}
        value={avgPrice}
        onChangeText={setAvgPrice}
        keyboardType="numeric"
        placeholder="€"
      />
      <Field
        label={t('notes')}
        value={notes}
        onChangeText={setNotes}
        multiline
      />

      <Text style={[styles.label, { color: palette.textMuted }]}>
        {t('photo')} / {t('menu')}
      </Text>
      <View style={styles.mediaRow}>
        {media.map((m, i) => (
          <View key={i} style={styles.thumbWrap}>
            {m.kind === 'menu_pdf' ? (
              <View
                style={[styles.thumb, { backgroundColor: palette.surfaceAlt }]}
              >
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
        <Button
          title={t('addPhoto')}
          variant="ghost"
          onPress={() => addPhoto('place_photo')}
        />
        <Button
          title={t('addMenuPhoto')}
          variant="ghost"
          onPress={() => addPhoto('menu_photo')}
        />
        <Button
          title={t('addMenuPdf')}
          variant="ghost"
          onPress={() => addPhoto('menu_pdf')}
        />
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
  label: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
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
