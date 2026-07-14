import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { space, type } from '../theme/tokens';

/**
 * Consistent section eyebrow used across every screen. Previously each screen
 * re-implemented its own section title with slightly different size/margins —
 * this unifies them into one tracked, uppercase, muted label.
 */
export function SectionHeader({
  title,
  right,
  first,
  style,
}: {
  title: string;
  /** Optional trailing accessory (e.g. a count or action). */
  right?: React.ReactNode;
  /** Drop the top margin when it's the first element on the screen. */
  first?: boolean;
  style?: ViewStyle;
}) {
  const { palette } = useTheme();
  return (
    <View style={[styles.row, first && styles.first, style]}>
      <Text style={[type.overline, { color: palette.textMuted }]}>{title}</Text>
      {right ? <View>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: space.xxl,
    marginBottom: space.sm,
  },
  first: { marginTop: 0 },
});
