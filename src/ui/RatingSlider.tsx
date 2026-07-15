import Slider from '@react-native-community/slider';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { space } from '../theme/tokens';
import { RatingBadge } from './RatingBadge';

/** 20-step rating slider: 0.5 to 10 in half-point increments. */
export function RatingSlider({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  const { palette } = useTheme();
  return (
    <View style={styles.row}>
      <Slider
        style={{ flex: 1, height: 40 }}
        minimumValue={0.5}
        maximumValue={10}
        step={0.5}
        value={value}
        onValueChange={(v) => onChange(Math.round(v * 2) / 2)}
        minimumTrackTintColor={palette.primary}
        maximumTrackTintColor={palette.border}
        thumbTintColor={palette.primary}
      />
      <RatingBadge value={value} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
