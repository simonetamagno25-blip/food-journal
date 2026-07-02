import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Badge, computeBadges } from '../../src/domain/badges';
import { computeSpendTrend, SpendTrendPoint } from '../../src/domain/spendTrend';
import { computeStats, DashboardStats } from '../../src/domain/stats';
import { Place, Visit } from '../../src/domain/types';
import { useI18n } from '../../src/i18n/I18nContext';
import { usePrefs } from '../../src/prefs/PrefsContext';
import { loadBackup } from '../../src/repositories/backup';
import { getDashboardData, Period } from '../../src/repositories/dashboard';
import { useTheme } from '../../src/theme/ThemeContext';
import { BadgesRow } from '../../src/ui/BadgesRow';
import { Segmented } from '../../src/ui/Controls';
import { SpendTrendChart } from '../../src/ui/SpendTrendChart';
import { StatCard } from '../../src/ui/StatCard';
import { SuggestModal } from '../../src/ui/SuggestModal';

const PERIODS: Period[] = ['all', 'day', 'week', 'month', 'year'];

export default function Dashboard() {
  const { palette } = useTheme();
  const { t } = useI18n();
  const { currency } = usePrefs();
  const [period, setPeriod] = useState<Period>('all');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [allVisits, setAllVisits] = useState<Visit[]>([]);
  const [allPlaces, setAllPlaces] = useState<Place[]>([]);
  const [trendCat, setTrendCat] = useState<string>('__all__');

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const { places, dishes, totalSpend } = await getDashboardData(period);
        if (active) setStats(computeStats(places, dishes, totalSpend));
        // Badges and price trend are all-time: use the full dataset.
        const all = await loadBackup();
        if (active) {
          setBadges(computeBadges(all.places, all.visits, all.dishes));
          setAllVisits(all.visits);
          setAllPlaces(all.places);
        }
      })();
      return () => {
        active = false;
      };
    }, [period])
  );

  const trendCategories = [...new Set(allPlaces.map((p) => p.category))];
  const trend: SpendTrendPoint[] = computeSpendTrend(
    allVisits,
    allPlaces,
    trendCat === '__all__' ? undefined : trendCat
  );

  const s = stats;

  return (
    <ScrollView
      style={{ backgroundColor: palette.bg }}
      contentContainerStyle={styles.content}
    >
      <Segmented<Period>
        options={PERIODS}
        value={period}
        onChange={setPeriod}
        labelOf={(p) => t(`period_${p}`)}
      />
      <View style={{ height: 8 }} />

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
          value={`${currency} ${(s?.totalSpend ?? 0).toFixed(2)}`}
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

      <Text style={[styles.section, { color: palette.textMuted }]}>
        {t('badges')}
      </Text>
      <BadgesRow badges={badges} />

      <Text style={[styles.section, { color: palette.textMuted }]}>
        {t('spendTrend')}
      </Text>
      {trendCategories.length > 1 && (
        <Segmented
          options={['__all__', ...trendCategories]}
          value={trendCat}
          onChange={setTrendCat}
          labelOf={(v) => (v === '__all__' ? t('allCategories') : v)}
        />
      )}
      <Text style={{ color: palette.textMuted, fontSize: 12 }}>
        {t('avgPerVisit')}
      </Text>
      <SpendTrendChart trend={trend} />

      <Pressable
        onPress={() => setSuggestOpen(true)}
        style={[styles.suggestBtn, { backgroundColor: palette.primary }]}
      >
        <Ionicons name="dice-outline" size={22} color={palette.primaryText} />
        <Text style={{ color: palette.primaryText, fontSize: 16, fontWeight: '800' }}>
          {t('whereTonight')}
        </Text>
      </Pressable>
      <SuggestModal visible={suggestOpen} onClose={() => setSuggestOpen(false)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12 },
  row: { flexDirection: 'row', gap: 12 },
  section: { fontSize: 14, fontWeight: '700', marginTop: 12 },
  suggestBtn: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 14,
    marginTop: 16,
  },
});
