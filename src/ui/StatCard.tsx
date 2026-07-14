import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { space, tabularNums, type } from '../theme/tokens';
import { Card } from './Card';

export function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  const { palette } = useTheme();
  return (
    <Card style={styles.card}>
      <Text style={[type.overline, { color: palette.textMuted }]} numberOfLines={1}>
        {label}
      </Text>
      <Text
        style={[type.stat, tabularNums, styles.value, { color: palette.text }]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      {hint ? (
        <Text style={[type.caption, { color: palette.textMuted }]} numberOfLines={1}>
          {hint}
        </Text>
      ) : (
        <View />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 150, gap: space.xs },
  value: { marginTop: space.xs },
});
