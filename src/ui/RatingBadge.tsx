import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ratingColor } from '../theme/themes';

export function RatingBadge({
  value,
  size = 'md',
}: {
  value: number | null;
  size?: 'sm' | 'md' | 'lg';
}) {
  const bg = ratingColor(value);
  const dims =
    size === 'lg'
      ? { padH: 14, padV: 8, font: 20 }
      : size === 'sm'
      ? { padH: 8, padV: 3, font: 13 }
      : { padH: 10, padV: 5, font: 16 };
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: bg,
          paddingHorizontal: dims.padH,
          paddingVertical: dims.padV,
        },
      ]}
    >
      <Text style={[styles.text, { fontSize: dims.font }]}>
        {value == null ? '—' : value.toFixed(1).replace(/\.0$/, '')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  text: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
});
