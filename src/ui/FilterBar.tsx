import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { getCategories } from '../domain/categories';
import { PlaceFilter } from '../domain/types';
import { useI18n } from '../i18n/I18nContext';
import { useTheme } from '../theme/ThemeContext';
import { radius, space, touchTarget, type } from '../theme/tokens';
import { Segmented } from './Controls';

const RATINGS = [6, 7, 8, 9];
const PRICES: { label: string; min?: number; max?: number }[] = [
  { label: '€', min: 0, max: 15 },
  { label: '€€', min: 15, max: 30 },
  { label: '€€€', min: 30, max: 60 },
  { label: '€€€€', min: 60 },
];

export function FilterBar({
  filter,
  onChange,
  cities,
  tags = [],
}: {
  filter: PlaceFilter;
  onChange: (f: PlaceFilter) => void;
  cities: string[];
  tags?: string[];
}) {
  const { palette } = useTheme();
  const { t } = useI18n();
  const [categories, setCategories] = useState<string[]>([]);

  useEffect(() => {
    getCategories().then(setCategories);
  }, []);

  const priceLabel = (p: (typeof PRICES)[number]) => p.label;
  const activePrice = PRICES.find(
    (p) => p.min === filter.minPrice && p.max === filter.maxPrice
  );

  return (
    <View style={styles.wrap}>
      <TextInput
        value={filter.search ?? ''}
        onChangeText={(v) => onChange({ ...filter, search: v || undefined })}
        placeholder={t('search')}
        placeholderTextColor={palette.textMuted}
        style={[
          styles.search,
          {
            backgroundColor: palette.surfaceAlt,
            color: palette.text,
            borderColor: palette.border,
          },
        ]}
      />

      <View style={styles.flagRow}>
        <FlagChip
          label={`⭐ ${t('favorites')}`}
          active={!!filter.favorite}
          onPress={() =>
            onChange({ ...filter, favorite: filter.favorite ? undefined : true })
          }
        />
        <FlagChip
          label={t('toTry')}
          active={!!filter.toTry}
          onPress={() =>
            onChange({ ...filter, toTry: filter.toTry ? undefined : true })
          }
        />
        <FlagChip
          label={`☠️ ${t('blacklist')}`}
          active={!!filter.blacklisted}
          onPress={() =>
            onChange({
              ...filter,
              blacklisted: filter.blacklisted ? undefined : true,
            })
          }
        />
      </View>

      {tags.length > 0 && (
        <>
          <Text style={[styles.label, { color: palette.textMuted }]}>
            {t('tags')}
          </Text>
          <Segmented
            options={['__all__', ...tags]}
            value={filter.tag ?? '__all__'}
            onChange={(v) =>
              onChange({ ...filter, tag: v === '__all__' ? undefined : v })
            }
            labelOf={(v) => (v === '__all__' ? t('allTags') : `#${v}`)}
          />
        </>
      )}

      <Text style={[styles.label, { color: palette.textMuted }]}>
        {t('category')}
      </Text>
      <Segmented
        options={['__all__', ...categories]}
        value={filter.category ?? '__all__'}
        onChange={(v) =>
          onChange({
            ...filter,
            category: v === '__all__' ? undefined : v,
          })
        }
        labelOf={(v) => (v === '__all__' ? t('allCategories') : v)}
      />

      <Text style={[styles.label, { color: palette.textMuted }]}>
        {t('minRating')}
      </Text>
      <Segmented
        options={[0, ...RATINGS]}
        value={filter.minRating ?? 0}
        onChange={(v) =>
          onChange({ ...filter, minRating: v === 0 ? undefined : (v as number) })
        }
        labelOf={(v) => (v === 0 ? '—' : `≥ ${v}`)}
      />

      <Text style={[styles.label, { color: palette.textMuted }]}>
        {t('priceRange')}
      </Text>
      <Segmented
        options={['__all__', ...PRICES.map(priceLabel)]}
        value={activePrice ? activePrice.label : '__all__'}
        onChange={(v) => {
          if (v === '__all__') {
            onChange({ ...filter, minPrice: undefined, maxPrice: undefined });
          } else {
            const p = PRICES.find((x) => x.label === v)!;
            onChange({ ...filter, minPrice: p.min, maxPrice: p.max });
          }
        }}
        labelOf={(v) => (v === '__all__' ? '—' : v)}
      />

      {cities.length > 0 && (
        <>
          <Text style={[styles.label, { color: palette.textMuted }]}>
            {t('city')}
          </Text>
          <Segmented
            options={['__all__', ...cities]}
            value={filter.city ?? '__all__'}
            onChange={(v) =>
              onChange({ ...filter, city: v === '__all__' ? undefined : v })
            }
            labelOf={(v) => (v === '__all__' ? t('allCities') : v)}
          />
        </>
      )}
    </View>
  );
}

function FlagChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const { palette } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.flagChip,
        {
          backgroundColor: active ? palette.primary : palette.surfaceAlt,
          borderColor: active ? palette.primary : palette.border,
        },
      ]}
    >
      <Text
        style={[
          type.label,
          { color: active ? palette.primaryText : palette.text },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm, paddingBottom: space.sm },
  search: {
    ...type.body,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: space.md + 2,
    height: touchTarget,
  },
  label: { ...type.label, marginTop: space.sm },
  flagRow: { flexDirection: 'row', gap: space.sm, marginTop: space.sm },
  flagChip: {
    paddingVertical: space.sm,
    paddingHorizontal: space.md + 2,
    borderRadius: radius.xl,
    borderWidth: 1,
  },
});
