import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { computeStats, DashboardStats } from '../../src/domain/stats';
import { useI18n } from '../../src/i18n/I18nContext';
import { listDishes } from '../../src/repositories/dishes';
import { listPlaces } from '../../src/repositories/places';
import { getTotalSpend } from '../../src/repositories/visits';
import { useTheme } from '../../src/theme/ThemeContext';
import { StatCard } from '../../src/ui/StatCard';

export default function Dashboard() {
  const { palette } = useTheme();
  const { t } = useI18n();
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const [places, dishes, spend] = await Promise.all([
          listPlaces(),
          listDishes(),
          getTotalSpend(),
        ]);
        if (active) setStats(computeStats(places, dishes, spend));
      })();
      return () => {
        active = false;
      };
    }, [])
  );

  const s = stats;

  return (
    <ScrollView
      style={{ backgroundColor: palette.bg }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.row}>
        <StatCard label={t('totalPlaces')} value={String(s?.totalPlaces ?? 0)} />
        <StatCard
          label={t('overallAvg')}
          value={s?.overallAvgRating != null ? s.overallAvgRating.toFixed(1) : '—'}
        />
      </View>
      <View style={styles.row}>
        <StatCard
          label={t('totalSpend')}
          value={`€ ${(s?.totalSpend ?? 0).toFixed(2)}`}
        />
      </View>

      <Text style={[styles.section, { color: palette.textMuted }]}>
        {t('favoritePlace')}
      </Text>
      {s?.favoritePlace ? (
        <StatCard
          label={s.favoritePlace.name}
          value={s.favoritePlace.avgRating.toFixed(1)}
          hint={t('overallAvg')}
        />
      ) : (
        <Text style={{ color: palette.textMuted }}>—</Text>
      )}

      <Text style={[styles.section, { color: palette.textMuted }]}>
        {t('favoriteDish')}
      </Text>
      {s?.favoriteDish ? (
        <StatCard
          label={s.favoriteDish.name}
          value={s.favoriteDish.rating.toFixed(1)}
          hint={t('rating')}
        />
      ) : (
        <Text style={{ color: palette.textMuted }}>—</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12 },
  row: { flexDirection: 'row', gap: 12 },
  section: { fontSize: 14, fontWeight: '700', marginTop: 12 },
});
