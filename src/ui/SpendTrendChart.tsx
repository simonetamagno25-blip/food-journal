import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SpendTrendPoint } from '../domain/spendTrend';
import { usePrefs } from '../prefs/PrefsContext';
import { useTheme } from '../theme/ThemeContext';
import { radius, space, tabularNums, type } from '../theme/tokens';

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
          <Text style={[styles.value, tabularNums, { color: palette.text }]}>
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
          <Text style={[styles.year, tabularNums, { color: palette.textMuted }]}>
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
    gap: space.md,
    paddingVertical: space.sm,
  },
  col: { alignItems: 'center', flex: 1, maxWidth: 80 },
  bar: { width: '68%', borderRadius: radius.sm, minHeight: 8 },
  value: { ...type.caption, fontWeight: '700', marginBottom: space.xs },
  year: { ...type.caption, fontWeight: '700', marginTop: space.xs },
});
