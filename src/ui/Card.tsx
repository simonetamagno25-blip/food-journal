import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { elevation, hairline, radius, space } from '../theme/tokens';

export function Card({
  children,
  style,
  /** `flat` drops the shadow (e.g. rows inside a list). */
  variant = 'raised',
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  variant?: 'raised' | 'flat';
}) {
  const { palette } = useTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.elevated,
          borderColor: palette.border,
        },
        variant === 'raised' && elevation(1, palette.shadow),
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: hairline,
    padding: space.lg,
  },
});
