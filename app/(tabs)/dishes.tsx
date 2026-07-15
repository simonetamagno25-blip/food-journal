import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Dish } from '../../src/domain/types';
import { useI18n } from '../../src/i18n/I18nContext';
import { usePrefs } from '../../src/prefs/PrefsContext';
import { listDishes } from '../../src/repositories/dishes';
import { listMedia } from '../../src/repositories/media';
import { listPlaces } from '../../src/repositories/places';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/ui/Card';
import { RatingBadge } from '../../src/ui/RatingBadge';

export default function DishesScreen() {
  const { palette } = useTheme();
  const { t } = useI18n();
  const { currency } = usePrefs();
  const router = useRouter();
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [placeNames, setPlaceNames] = useState<Record<number, string>>({});
  const [placeCurrency, setPlaceCurrency] = useState<Record<number, string>>({});
  const [photos, setPhotos] = useState<Record<number, string>>({});

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const [d, places, media] = await Promise.all([
          listDishes(),
          listPlaces(),
          listMedia({ kind: 'dish_photo' }),
        ]);
        const names: Record<number, string> = {};
        const curr: Record<number, string> = {};
        for (const p of places) {
          names[p.id] = p.name;
          if (p.currency) curr[p.id] = p.currency;
        }
        const ph: Record<number, string> = {};
        for (const m of media) {
          if (m.dishId != null && ph[m.dishId] == null) ph[m.dishId] = m.path;
        }
        setDishes(d);
        setPlaceNames(names);
        setPlaceCurrency(curr);
        setPhotos(ph);
      })();
    }, [])
  );

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <FlatList
        data={dishes}
        keyExtractor={(d) => String(d.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={{ marginTop: 40 }}>
            <Text style={[styles.empty, { color: palette.textMuted }]}>
              {t('noDishes')}
            </Text>
            <Text style={[styles.emptyHint, { color: palette.textMuted }]}>
              {t('noDishesHint')}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/place/${item.placeId}`)}>
            <Card style={styles.row}>
              {photos[item.id] ? (
                <Image source={{ uri: photos[item.id] }} style={styles.thumb} />
              ) : (
                <View style={[styles.thumb, { backgroundColor: palette.surfaceAlt }]} />
              )}
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ color: palette.text, fontWeight: '700', fontSize: 16 }}>
                  {item.name}
                </Text>
                <Text style={{ color: palette.textMuted, marginTop: 2 }}>
                  {placeNames[item.placeId] ?? ''}
                  {item.price != null
                    ? ` · ${placeCurrency[item.placeId] ?? currency} ${item.price.toFixed(2)}`
                    : ''}
                </Text>
              </View>
              <RatingBadge value={item.rating} />
            </Card>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 12 },
  empty: { textAlign: 'center', fontSize: 15, fontWeight: '600' },
  emptyHint: { textAlign: 'center', fontSize: 13, marginTop: 8, paddingHorizontal: 30 },
  row: { flexDirection: 'row', alignItems: 'center' },
  thumb: { width: 60, height: 60, borderRadius: 10 },
});
