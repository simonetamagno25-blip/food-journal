import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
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
      <Text style={[styles.label, { color: palette.textMuted }]}>{label}</Text>
      <Text style={[styles.value, { color: palette.text }]} numberOfLines={1}>
        {value}
      </Text>
      {hint ? (
        <Text style={[styles.hint, { color: palette.textMuted }]} numberOfLines={1}>
          {hint}
        </Text>
      ) : (
        <View />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 150 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  value: { fontSize: 26, fontWeight: '800' },
  hint: { fontSize: 12, marginTop: 4 },
});
