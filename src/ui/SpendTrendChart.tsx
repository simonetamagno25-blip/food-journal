import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SpendTrendPoint } from '../domain/spendTrend';
import { usePrefs } from '../prefs/PrefsContext';
import { useTheme } from '../theme/ThemeContext';

const MAX_BAR_HEIGHT = 110;

/** Simple bar chart: average spend per visit, one bar per year. */
export function SpendTrendChart({ trend }: { trend: SpendTrendPoint[] }) {
  const { palette } = useTheme();
  const { currency } = usePrefs();
  if (trend.length === 0) {
    return <Text style={{ color: palette.textMuted }}>—</Text>;
  }
  const max = Math.max(...trend.map((p) => p.avgSpend));
  return (
    <View style={styles.chart}>
      {trend.map((p) => (
        <View key={p.year} style={styles.col}>
          <Text style={[styles.value, { color: palette.text }]}>
            {currency}
            {p.avgSpend >= 100 ? Math.round(p.avgSpend) : p.avgSpend.toFixed(2)}
          </Text>
          <View
            style={[
              styles.bar,
              {
                backgroundColor: palette.primary,
                height: Math.max(8, (p.avgSpend / max) * MAX_BAR_HEIGHT),
              },
            ]}
          />
          <Text style={[styles.year, { color: palette.textMuted }]}>
            {p.year}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 14,
    paddingVertical: 8,
  },
  col: { alignItems: 'center', flex: 1, maxWidth: 80 },
  bar: { width: '70%', borderRadius: 6 },
  value: { fontSize: 11, fontWeight: '700', marginBottom: 4 },
  year: { fontSize: 12, fontWeight: '700', marginTop: 4 },
});
