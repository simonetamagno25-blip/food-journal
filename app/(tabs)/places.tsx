import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  FlatList,
  ImageBackground,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { PlaceFilter, PlaceWithRating } from '../../src/domain/types';
import { useI18n } from '../../src/i18n/I18nContext';
import { usePrefs } from '../../src/prefs/PrefsContext';
import { listAllTags, listCities, listPlaces } from '../../src/repositories/places';
import { listMedia } from '../../src/repositories/media';
import { useTheme } from '../../src/theme/ThemeContext';
import { FilterBar } from '../../src/ui/FilterBar';
import { RatingBadge } from '../../src/ui/RatingBadge';

export default function PlacesScreen() {
  const { palette } = useTheme();
  const { t } = useI18n();
  const { compactList, sortOrder } = usePrefs();
  const router = useRouter();
  const [places, setPlaces] = useState<PlaceWithRating[]>([]);
  const [covers, setCovers] = useState<Record<number, string>>({});
  const [cities, setCities] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [filter, setFilter] = useState<PlaceFilter>({});

  const load = useCallback(async (f: PlaceFilter) => {
    const [rows, cityList, tagList, media] = await Promise.all([
      listPlaces(f, sortOrder),
      listCities(),
      listAllTags(),
      listMedia({ kind: 'place_photo' }),
    ]);
    const map: Record<number, string> = {};
    for (const m of media) {
      if (m.placeId != null && map[m.placeId] == null) map[m.placeId] = m.path;
    }
    setPlaces(rows);
    setCovers(map);
    setCities(cityList);
    setTags(tagList);
  }, [sortOrder]);

  useFocusEffect(
    useCallback(() => {
      load(filter);
    }, [filter, load])
  );

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <FlatList
        data={places}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <FilterBar filter={filter} onChange={setFilter} cities={cities} tags={tags} />
        }
        ListEmptyComponent={
          <Text style={[styles.empty, { color: palette.textMuted }]}>
            {t('noPlaces')}
          </Text>
        }
        renderItem={({ item }) =>
          compactList ? (
            <CompactRow
              place={item}
              onPress={() => router.push(`/place/${item.id}`)}
            />
          ) : (
            <PlaceCard
              place={item}
              cover={covers[item.id]}
              onPress={() => router.push(`/place/${item.id}`)}
            />
          )
        }
      />
      <Pressable
        style={[styles.fab, { backgroundColor: palette.primary }]}
        onPress={() => router.push('/place/edit')}
      >
        <Ionicons name="add" size={30} color={palette.primaryText} />
      </Pressable>
    </View>
  );
}

function CompactRow({
  place,
  onPress,
}: {
  place: PlaceWithRating;
  onPress: () => void;
}) {
  const { palette } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.compactRow,
        { backgroundColor: palette.surface, borderColor: palette.border },
      ]}
    >
      <View style={{ flex: 1 }}>
        <Text
          style={{ color: palette.text, fontSize: 15, fontWeight: '700' }}
          numberOfLines={1}
        >
          {place.blacklisted ? '☠️ ' : ''}
          {place.favorite ? '⭐ ' : ''}
          {place.name}
        </Text>
        <Text
          style={{ color: palette.textMuted, fontSize: 12, marginTop: 1 }}
          numberOfLines={1}
        >
          {place.category}
          {place.city ? ` · ${place.city}` : ''}
          {place.tags.length ? ` · ${place.tags.map((x) => `#${x}`).join(' ')}` : ''}
        </Text>
      </View>
      <RatingBadge value={place.avgRating} />
    </Pressable>
  );
}

function PlaceCard({
  place,
  cover,
  onPress,
}: {
  place: PlaceWithRating;
  cover?: string;
  onPress: () => void;
}) {
  const { palette } = useTheme();
  const { t } = useI18n();
  return (
    <Pressable onPress={onPress} style={styles.cardWrap}>
      <ImageBackground
        source={cover ? { uri: cover } : undefined}
        style={[styles.card, { backgroundColor: palette.surfaceAlt }]}
        imageStyle={styles.cardImage}
      >
        <View style={styles.overlay} />
        <View style={styles.badgeTop}>
          {place.toTry ? (
            <View style={styles.toTryPill}>
              <Text style={styles.toTryText}>{t('toTry')}</Text>
            </View>
          ) : null}
          <View style={{ flex: 1 }} />
          {place.blacklisted ? (
            <Ionicons
              name="skull"
              size={20}
              color="#FF5A5A"
              style={{ marginRight: 8 }}
            />
          ) : null}
          {place.favorite ? (
            <Ionicons
              name="star"
              size={20}
              color="#F5C518"
              style={{ marginRight: 8 }}
            />
          ) : null}
          <RatingBadge value={place.avgRating} size="lg" />
        </View>
        <View style={styles.cardFooter}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {place.name}
          </Text>
          <Text style={styles.cardSub} numberOfLines={1}>
            {place.category}
            {place.city ? ` · ${place.city}` : ''}
            {place.visitCount ? ` · ${place.visitCount} ` : ''}
          </Text>
          {place.tags.length > 0 ? (
            <Text style={styles.cardTags} numberOfLines={1}>
              {place.tags.map((x) => `#${x}`).join(' ')}
            </Text>
          ) : null}
        </View>
      </ImageBackground>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 14, paddingBottom: 90 },
  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  empty: { textAlign: 'center', marginTop: 40, fontSize: 15 },
  cardWrap: { borderRadius: 18, overflow: 'hidden' },
  card: { height: 190, justifyContent: 'space-between' },
  cardImage: { borderRadius: 18 },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  badgeTop: { padding: 12, flexDirection: 'row', alignItems: 'center' },
  toTryPill: {
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  toTryText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  cardFooter: { padding: 14 },
  cardTitle: { color: '#fff', fontSize: 22, fontWeight: '800' },
  cardSub: { color: '#e6e6e6', fontSize: 14, marginTop: 2, fontWeight: '600' },
  cardTags: { color: '#d9d9d9', fontSize: 12, marginTop: 2, fontWeight: '600' },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
});
