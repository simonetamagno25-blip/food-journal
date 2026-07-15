import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import React, { useRef } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import ViewShot, { ViewShotRef } from 'react-native-view-shot';
import {
  buildPlacePackage,
  placePackageToText,
} from '../domain/placePackage';
import { Dish, Place, Visit } from '../domain/types';
import { useI18n } from '../i18n/I18nContext';
import { useTheme } from '../theme/ThemeContext';
import { radius, space, type } from '../theme/tokens';
import { Button } from './Controls';

export function ShareCardModal({
  visible,
  onClose,
  place,
  avg,
  visits,
  dishes,
  tags,
  coverUri,
}: {
  visible: boolean;
  onClose: () => void;
  place: Place;
  avg: number | null;
  visits: Visit[];
  dishes: Dish[];
  tags: string[];
  coverUri?: string;
}) {
  const { palette } = useTheme();
  const { t } = useI18n();
  const shotRef = useRef<ViewShotRef>(null);

  const topDishes = dishes
    .filter((d) => d.rating != null)
    .slice(0, 3);

  const shareImage = async () => {
    const uri = await shotRef.current?.capture?.();
    if (uri && (await Sharing.isAvailableAsync())) {
      await Sharing.shareAsync(uri, { mimeType: 'image/png' });
    }
  };

  const shareText = async () => {
    const pkg = buildPlacePackage(place, visits, dishes, tags);
    await Share.share({ message: placePackageToText(pkg) });
  };

  const sharePackage = async () => {
    const pkg = buildPlacePackage(place, visits, dishes, tags);
    const safe = place.name.replace(/[^a-z0-9]/gi, '-').toLowerCase();
    const uri = `${FileSystem.cacheDirectory}fj-place-${safe}.json`;
    await FileSystem.writeAsStringAsync(uri, JSON.stringify(pkg, null, 2));
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, { mimeType: 'application/json' });
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: palette.surface }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.header}>
            <Text style={[type.heading, { color: palette.text }]}>
              {t('share')}
            </Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={24} color={palette.textMuted} />
            </Pressable>
          </View>

          <ScrollView style={{ maxHeight: 420 }}>
            <ViewShot
              ref={shotRef}
              options={{ format: 'png', quality: 1 }}
              style={[styles.card, { backgroundColor: palette.primary }]}
            >
              {coverUri ? (
                <Image source={{ uri: coverUri }} style={styles.cardImage} />
              ) : null}
              <View style={styles.cardBody}>
                <Text style={[styles.cardTitle, { color: palette.primaryText }]}>
                  {place.name}
                </Text>
                <Text style={[styles.cardSub, { color: palette.primaryText }]}>
                  {place.category}
                  {place.city ? ` · ${place.city}` : ''}
                </Text>
                {avg != null ? (
                  <Text style={[styles.cardRating, { color: palette.primaryText }]}>
                    ⭐ {avg}/10
                  </Text>
                ) : null}
                {topDishes.length > 0 ? (
                  <Text style={[styles.cardDishes, { color: palette.primaryText }]}>
                    🍽️{' '}
                    {topDishes
                      .map((d) => `${d.name} (${d.rating})`)
                      .join(' · ')}
                  </Text>
                ) : null}
                {place.notes ? (
                  <Text
                    style={[styles.cardNotes, { color: palette.primaryText }]}
                    numberOfLines={3}
                  >
                    “{place.notes}”
                  </Text>
                ) : null}
                {tags.length > 0 ? (
                  <Text style={[styles.cardTags, { color: palette.primaryText }]}>
                    {tags.map((x) => `#${x}`).join(' ')}
                  </Text>
                ) : null}
                <Text style={[styles.cardFooter, { color: palette.primaryText }]}>
                  Food Journal
                </Text>
              </View>
            </ViewShot>
          </ScrollView>

          <View style={{ gap: space.sm, marginTop: space.lg }}>
            <Button title={t('shareCard')} onPress={shareImage} />
            <Button title={t('shareText')} variant="ghost" onPress={shareText} />
            <Button title={t('sharePackage')} variant="ghost" onPress={sharePackage} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: space.xl,
    paddingBottom: space.xxxl + space.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: space.lg,
  },
  card: { borderRadius: 18, overflow: 'hidden' },
  cardImage: { width: '100%', height: 170 },
  cardBody: { padding: 16 },
  cardTitle: { fontSize: 24, fontWeight: '800' },
  cardSub: { fontSize: 14, fontWeight: '600', marginTop: 2, opacity: 0.9 },
  cardRating: { fontSize: 20, fontWeight: '800', marginTop: 10 },
  cardDishes: { fontSize: 13, fontWeight: '600', marginTop: 8, opacity: 0.95 },
  cardNotes: { fontSize: 14, fontStyle: 'italic', marginTop: 8, opacity: 0.95 },
  cardTags: { fontSize: 13, fontWeight: '700', marginTop: 8, opacity: 0.9 },
  cardFooter: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 14,
    opacity: 0.7,
    textAlign: 'right',
  },
});
