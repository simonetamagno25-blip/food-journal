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
import { useI18n } from '../../src/i18n/I18nContext';
import { usePrefs } from '../../src/prefs/PrefsContext';
import { pickImage } from '../../src/media/pickers';
import {
  addDish,
  getDish,
  updateDish,
} from '../../src/repositories/dishes';
import {
  addMedia,
  deleteMedia,
  listMedia,
} from '../../src/repositories/media';
import { getPlace } from '../../src/repositories/places';
import { useTheme } from '../../src/theme/ThemeContext';
import { Button, Field } from '../../src/ui/Controls';
import { RatingSlider } from '../../src/ui/RatingSlider';

export default function DishEdit() {
  const { currency } = usePrefs();
  const { palette } = useTheme();
  const { t } = useI18n();
  const router = useRouter();
  const params = useLocalSearchParams<{ placeId: string; id?: string }>();
  const placeId = Number(params.placeId);
  const id = params.id ? Number(params.id) : undefined;

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [rating, setRating] = useState<number>(8);
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState<{ path: string; mediaId?: number } | null>(null);
  const [placeCurrency, setPlaceCurrency] = useState<string>(currency);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    getPlace(placeId).then((p) => {
      if (p?.currency) setPlaceCurrency(p.currency);
    });
  }, [placeId]);

  useEffect(() => {
    if (id == null) return;
    (async () => {
      const d = await getDish(id);
      if (!d) return;
      setName(d.name);
      setPrice(d.price != null ? String(d.price) : '');
      setRating(d.rating ?? 8);
      setNotes(d.notes ?? '');
      const m = await listMedia({ dishId: id, kind: 'dish_photo' });
      if (m[0]) setPhoto({ path: m[0].path, mediaId: m[0].id });
    })();
  }, [id]);

  const choosePhoto = async () => {
    const path = await pickImage();
    if (path) setPhoto({ path });
  };

  const save = async () => {
    if (!name.trim()) {
      setError(t('required'));
      return;
    }
    const priceNum = price.trim() ? Number(price.replace(',', '.')) : null;
    const input = {
      name: name.trim(),
      price: priceNum != null && !isNaN(priceNum) ? priceNum : null,
      rating,
      notes: notes.trim() || null,
      visitId: null,
    };

    let dishId: number;
    if (id == null) {
      dishId = await addDish({ placeId, ...input });
    } else {
      dishId = id;
      await updateDish(id, input);
    }

    if (photo && photo.mediaId == null) {
      const existing = await listMedia({ dishId, kind: 'dish_photo' });
      for (const e of existing) await deleteMedia(e.id);
      await addMedia({ placeId, dishId, kind: 'dish_photo', path: photo.path });
    }
    router.back();
  };

  return (
    <ScrollView
      style={{ backgroundColor: palette.bg }}
      contentContainerStyle={styles.content}
    >
      <Stack.Screen options={{ title: id == null ? t('addDish') : t('editDish') }} />

      <Field
        label={t('dishName')}
        value={name}
        onChangeText={(v) => {
          setName(v);
          setError(undefined);
        }}
        error={error}
      />
      <Field
        label={t('dishPrice')}
        value={price}
        onChangeText={setPrice}
        keyboardType="numeric"
        placeholder={placeCurrency}
      />

      <Text style={[styles.label, { color: palette.textMuted }]}>{t('rating')}</Text>
      <RatingSlider value={rating} onChange={setRating} />
      <View style={{ height: 14 }} />

      <Field label={t('comments')} value={notes} onChangeText={setNotes} multiline />

      <Text style={[styles.label, { color: palette.textMuted }]}>{t('photo')}</Text>
      <View style={styles.photoRow}>
        {photo ? (
          <Image source={{ uri: photo.path }} style={styles.thumb} />
        ) : null}
        <Button
          title={t('addPhoto')}
          variant="ghost"
          onPress={choosePhoto}
        />
        {photo ? (
          <Pressable onPress={() => setPhoto(null)}>
            <Ionicons name="trash-outline" size={22} color={palette.danger} />
          </Pressable>
        ) : null}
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
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 72, height: 72, borderRadius: 10 },
});
