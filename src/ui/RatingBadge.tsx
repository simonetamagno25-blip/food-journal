import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { radius } from '../theme/tokens';
import { ratingColor, ratingTextColor } from '../theme/themes';

export function RatingBadge({
  value,
  size = 'md',
}: {
  value: number | null;
  size?: 'sm' | 'md' | 'lg';
}) {
  const bg = ratingColor(value);
  const fg = ratingTextColor(value);
  const dims =
    size === 'lg'
      ? { padH: 12, padV: 6, font: 19, minW: 44 }
      : size === 'sm'
      ? { padH: 8, padV: 3, font: 13, minW: 28 }
      : { padH: 10, padV: 5, font: 16, minW: 34 };
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: bg,
          paddingHorizontal: dims.padH,
          paddingVertical: dims.padV,
          minWidth: dims.minW,
        },
      ]}
    >
      <Text style={[styles.text, { fontSize: dims.font, color: fg }]}>
        {value == null ? '—' : value.toFixed(1).replace(/\.0$/, '')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: radius.md,
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontWeight: '800',
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums'],
  },
});
