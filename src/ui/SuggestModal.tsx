import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { getCategories } from '../domain/categories';
import { pickRandomPlace } from '../domain/suggest';
import { PlaceWithRating } from '../domain/types';
import { useI18n } from '../i18n/I18nContext';
import { listCities, listPlaces } from '../repositories/places';
import { useTheme } from '../theme/ThemeContext';
import { hairline, radius, space, type } from '../theme/tokens';
import { Button, Dropdown } from './Controls';
import { RatingBadge } from './RatingBadge';

const ALL = '__all__';

export function SuggestModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { palette } = useTheme();
  const { t } = useI18n();
  const router = useRouter();
  const [categories, setCategories] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [category, setCategory] = useState<string>(ALL);
  const [city, setCity] = useState<string>(ALL);
  const [result, setResult] = useState<PlaceWithRating | null>(null);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setResult(null);
    setSearched(false);
    getCategories().then(setCategories);
    listCities().then(setCities);
  }, [visible]);

  const pick = async () => {
    const places = await listPlaces({
      category: category === ALL ? undefined : category,
      city: city === ALL ? undefined : city,
    });
    setResult(pickRandomPlace(places));
    setSearched(true);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: palette.surface }]}
          onPress={(e) => e.stopPropagation()}
        >
          <Text style={[styles.title, type.heading, { color: palette.text }]}>
            {t('whereTonight')}
          </Text>
          <Dropdown
            label={t('category')}
            value={category}
            options={[ALL, ...categories]}
            labelOf={(v) => (v === ALL ? t('allCategories') : v)}
            onChange={setCategory}
          />
          <View style={{ height: space.md }} />
          {cities.length > 0 && (
            <Dropdown
              label={t('city')}
              value={city}
              options={[ALL, ...cities]}
              labelOf={(v) => (v === ALL ? t('allCities') : v)}
              onChange={setCity}
            />
          )}
          <View style={{ height: space.lg }} />

          {result ? (
            <Pressable
              onPress={() => {
                onClose();
                router.push(`/place/${result.id}`);
              }}
              style={[
                styles.result,
                { backgroundColor: palette.surfaceAlt, borderColor: palette.border },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[type.heading, { color: palette.text }]}>
                  {result.name}
                </Text>
                <Text style={[type.body, { color: palette.textMuted, marginTop: space.xs / 2 }]}>
                  {result.category}
                  {result.city ? ` · ${result.city}` : ''}
                </Text>
                <Text style={[type.bodyStrong, { color: palette.primary, marginTop: space.xs + 2 }]}>
                  {t('openPlace')} →
                </Text>
              </View>
              <RatingBadge value={result.avgRating} size="lg" />
            </Pressable>
          ) : searched ? (
            <Text
              style={{ color: palette.textMuted, textAlign: 'center', marginBottom: 12 }}
            >
              {t('noSuggestion')}
            </Text>
          ) : null}

          <Button title={result ? t('repick') : t('pick')} onPress={pick} />
          <View style={{ height: space.sm }} />
          <Button title={t('close')} variant="ghost" onPress={onClose} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: space.xl,
    paddingBottom: space.xxxl + space.xs,
  },
  title: { marginBottom: space.lg },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderRadius: radius.md,
    borderWidth: hairline,
    padding: space.md,
    marginBottom: space.lg,
  },
});
