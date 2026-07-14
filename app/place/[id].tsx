import { Ionicons } from '@expo/vector-icons';
import * as Sharing from 'expo-sharing';
import {
  Stack,
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Dish, Media, Place, Visit } from '../../src/domain/types';
import { useI18n } from '../../src/i18n/I18nContext';
import { usePrefs } from '../../src/prefs/PrefsContext';
import { listDishes } from '../../src/repositories/dishes';
import { listMedia } from '../../src/repositories/media';
import {
  deletePlace,
  getPlace,
  getPlaceTags,
  updatePlace,
} from '../../src/repositories/places';
import { ShareCardModal } from '../../src/ui/ShareCardModal';
import {
  avgRating,
  deleteVisit,
  listVisits,
} from '../../src/repositories/visits';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/ui/Card';
import { ImageViewer } from '../../src/ui/ImageViewer';
import { RatingBadge } from '../../src/ui/RatingBadge';

export default function PlaceDetail() {
  const { palette } = useTheme();
  const { t } = useI18n();
  const { currency } = usePrefs();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const id = Number(params.id);

  const [place, setPlace] = useState<Place | null>(null);
  const [avg, setAvg] = useState<number | null>(null);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [photos, setPhotos] = useState<Media[]>([]);
  const [menu, setMenu] = useState<Media[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [shareOpen, setShareOpen] = useState(false);
  const [viewerUri, setViewerUri] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [p, a, v, d, allMedia, tagList] = await Promise.all([
      getPlace(id),
      avgRating(id),
      listVisits(id),
      listDishes(id),
      listMedia({ placeId: id }),
      getPlaceTags(id),
    ]);
    setPlace(p);
    setAvg(a);
    setVisits(v);
    setDishes(d);
    setTags(tagList);
    setPhotos(allMedia.filter((m) => m.kind === 'place_photo' || m.kind === 'dish_photo'));
    setMenu(allMedia.filter((m) => m.kind === 'menu_photo' || m.kind === 'menu_pdf'));
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const openMenu = async (m: Media) => {
    if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(m.path);
  };

  const confirmDelete = () => {
    Alert.alert(t('deletePlace'), place?.name ?? '', [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: async () => {
          await deletePlace(id);
          router.back();
        },
      },
    ]);
  };

  const removeVisit = async (visitId: number) => {
    await deleteVisit(visitId);
    load();
  };

  const spends = visits
    .filter((v) => v.spend != null)
    .map((v) => v.spend as number);
  const avgSpend =
    spends.length > 0 ? spends.reduce((a, b) => a + b, 0) / spends.length : null;

  if (!place) return <View style={{ flex: 1, backgroundColor: palette.bg }} />;

  return (
    <ScrollView
      style={{ backgroundColor: palette.bg }}
      contentContainerStyle={styles.content}
    >
      <Stack.Screen
        options={{
          title: place.name,
          headerRight: () => (
            <View style={{ flexDirection: 'row', gap: 16 }}>
              <Pressable onPress={() => setShareOpen(true)}>
                <Ionicons name="share-social-outline" size={22} color={palette.text} />
              </Pressable>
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
              <Pressable
                onPress={async () => {
                  if (!place) return;
                  await updatePlace(id, { blacklisted: !place.blacklisted });
                  load();
                }}
              >
                <Ionicons
                  name={place?.blacklisted ? 'skull' : 'skull-outline'}
                  size={22}
                  color={place?.blacklisted ? palette.danger : palette.text}
                />
              </Pressable>
              <Pressable onPress={() => router.push(`/place/edit?id=${id}`)}>
                <Ionicons name="create-outline" size={22} color={palette.text} />
              </Pressable>
              <Pressable onPress={confirmDelete}>
                <Ionicons name="trash-outline" size={22} color={palette.danger} />
              </Pressable>
            </View>
          ),
        }}
      />

      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: palette.text }]}>{place.name}</Text>
          <Text style={{ color: palette.textMuted, marginTop: 2 }}>
            {place.category}
            {place.city ? ` · ${place.city}` : ''}
          </Text>
          {place.address ? (
            <Text style={{ color: palette.textMuted, marginTop: 2 }}>
              {place.address}
            </Text>
          ) : null}
          {place.toTry ? (
            <Text style={{ color: palette.primary, marginTop: 4, fontWeight: '700' }}>
              {t('toTry')}
            </Text>
          ) : null}
          {place.blacklisted ? (
            <Text style={{ color: palette.danger, marginTop: 4, fontWeight: '800' }}>
              ☠️ {t('blacklist')}
            </Text>
          ) : null}
        </View>
        <RatingBadge value={avg} size="lg" />
      </View>

      {avgSpend != null && (
        <Text style={{ color: palette.textMuted, marginTop: 8 }}>
          {t('avgBill')}: {place.currency ?? currency} {avgSpend.toFixed(2)}
          {spends.length > 1 ? ` · ${spends.length} ${t('visits')}` : ''}
        </Text>
      )}

      {tags.length > 0 && (
        <View style={styles.tagRow}>
          {tags.map((tag) => (
            <View
              key={tag}
              style={[
                styles.tagChip,
                { backgroundColor: palette.surfaceAlt, borderColor: palette.border },
              ]}
            >
              <Text style={{ color: palette.text, fontSize: 12, fontWeight: '600' }}>
                #{tag}
              </Text>
            </View>
          ))}
        </View>
      )}

      {photos.length > 0 && (
        <>
          <Text style={[styles.section, { color: palette.textMuted }]}>
            {t('gallery')}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {photos.map((m) => (
                <Pressable key={m.id} onPress={() => setViewerUri(m.path)}>
                  <Image source={{ uri: m.path }} style={styles.galleryImg} />
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </>
      )}

      {place.notes ? (
        <>
          <Text style={[styles.section, { color: palette.textMuted }]}>
            {t('notes')}
          </Text>
          <Card>
            <Text style={{ color: palette.text }}>{place.notes}</Text>
          </Card>
        </>
      ) : null}

      {menu.length > 0 && (
        <>
          <Text style={[styles.section, { color: palette.textMuted }]}>
            {t('menu')}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {menu.map((m) => (
                <Pressable
                  key={m.id}
                  onPress={() =>
                    m.kind === 'menu_pdf' ? openMenu(m) : setViewerUri(m.path)
                  }
                >
                  {m.kind === 'menu_pdf' ? (
                    <View style={[styles.pdfBox, { backgroundColor: palette.surfaceAlt }]}>
                      <Ionicons name="document-text" size={28} color={palette.text} />
                      <Text style={{ color: palette.textMuted, fontSize: 11 }}>
                        {t('viewPdf')}
                      </Text>
                    </View>
                  ) : (
                    <Image source={{ uri: m.path }} style={styles.galleryImg} />
                  )}
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </>
      )}

      <Text style={[styles.section, { color: palette.textMuted }]}>
        {t('visitHistory')}
      </Text>
      {visits.length === 0 ? (
        <Text style={{ color: palette.textMuted }}>{t('noVisits')}</Text>
      ) : (
        visits.map((v) => (
          <Pressable
            key={v.id}
            onPress={() => router.push(`/visit/edit?placeId=${id}&id=${v.id}`)}
          >
            <Card style={styles.rowCard}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: palette.text, fontWeight: '700' }}>{v.date}</Text>
                {v.kind && v.kind !== 'dinein' ? (
                  <Text style={{ color: palette.primary, marginTop: 2, fontWeight: '600' }}>
                    {t(v.kind)}
                  </Text>
                ) : null}
                {v.notes ? (
                  <Text style={{ color: palette.textMuted, marginTop: 2 }}>{v.notes}</Text>
                ) : null}
                {v.spend != null ? (
                  <Text style={{ color: palette.textMuted, marginTop: 2 }}>
                    {place?.currency ?? currency} {v.spend.toFixed(2)}
                  </Text>
                ) : null}
              </View>
              <RatingBadge value={v.rating} />
              <Pressable onPress={() => removeVisit(v.id)} style={{ marginLeft: 12 }} hitSlop={8}>
                <Ionicons name="trash-outline" size={18} color={palette.danger} />
              </Pressable>
            </Card>
          </Pressable>
        ))
      )}

      <Text style={[styles.section, { color: palette.textMuted }]}>
        {t('dishesTried')}
      </Text>
      {dishes.length === 0 ? (
        <Text style={{ color: palette.textMuted }}>{t('noDishes')}</Text>
      ) : (
        dishes.map((d) => (
          <Pressable key={d.id} onPress={() => router.push(`/dish/edit?placeId=${id}&id=${d.id}`)}>
            <Card style={styles.rowCard}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: palette.text, fontWeight: '700' }}>{d.name}</Text>
                {d.price != null ? (
                  <Text style={{ color: palette.textMuted, marginTop: 2 }}>
                    {place?.currency ?? currency} {d.price.toFixed(2)}
                  </Text>
                ) : null}
              </View>
              <RatingBadge value={d.rating} />
            </Card>
          </Pressable>
        ))
      )}

      <View style={{ height: 18 }} />
      <View style={styles.actionRow}>
        <Pressable
          style={[styles.action, { backgroundColor: palette.primary }]}
          onPress={() => router.push(`/visit/edit?placeId=${id}`)}
        >
          <Ionicons name="add" size={18} color={palette.primaryText} />
          <Text style={[styles.actionText, { color: palette.primaryText }]}>
            {t('addVisit')}
          </Text>
        </Pressable>
        <Pressable
          style={[styles.action, { backgroundColor: palette.surfaceAlt, borderColor: palette.border, borderWidth: 1 }]}
          onPress={() => router.push(`/dish/edit?placeId=${id}`)}
        >
          <Ionicons name="add" size={18} color={palette.text} />
          <Text style={[styles.actionText, { color: palette.text }]}>
            {t('addDish')}
          </Text>
        </Pressable>
      </View>

      <ShareCardModal
        visible={shareOpen}
        onClose={() => setShareOpen(false)}
        place={place}
        avg={avg}
        visits={visits}
        dishes={dishes}
        tags={tags}
        coverUri={photos[0]?.path}
      />

      <ImageViewer
        uri={viewerUri}
        visible={viewerUri != null}
        onClose={() => setViewerUri(null)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40 },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  title: { fontSize: 24, fontWeight: '800' },
  section: { fontSize: 14, fontWeight: '700', marginTop: 20, marginBottom: 8 },
  galleryImg: { width: 130, height: 130, borderRadius: 12 },
  pdfBox: {
    width: 100,
    height: 130,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  actionRow: { flexDirection: 'row', gap: 12 },
  action: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: { fontWeight: '700', fontSize: 15 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  tagChip: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
});
