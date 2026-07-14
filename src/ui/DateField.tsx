import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { localYMD, parseYMD } from '../domain/dates';
import { useTheme } from '../theme/ThemeContext';
import { radius, space, touchTarget, type } from '../theme/tokens';

/** Date input (YYYY-MM-DD): typable field plus a calendar button that opens
 *  the native date picker. */
export function DateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const { palette } = useTheme();
  const [showPicker, setShowPicker] = useState(false);
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.wrap}>
      <Text style={[type.label, styles.label, { color: palette.textMuted }]}>{label}</Text>
      <View style={styles.row}>
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={palette.textMuted}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[
            type.body,
            styles.input,
            {
              backgroundColor: palette.surfaceAlt,
              color: palette.text,
              borderColor: focused ? palette.primary : palette.border,
              borderWidth: focused ? 1.5 : 1,
            },
          ]}
        />
        <Pressable
          onPress={() => setShowPicker(true)}
          android_ripple={{ color: palette.border, borderless: false }}
          style={[
            styles.calendarBtn,
            { backgroundColor: palette.surfaceAlt, borderColor: palette.border },
          ]}
        >
          <Ionicons name="calendar-outline" size={22} color={palette.primary} />
        </Pressable>
      </View>
      {showPicker ? (
        <DateTimePicker
          value={parseYMD(value) ?? new Date()}
          mode="date"
          onChange={(event, selected) => {
            setShowPicker(false);
            if (event.type === 'set' && selected) onChange(localYMD(selected));
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: space.lg },
  label: { marginBottom: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  input: {
    flex: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    height: touchTarget,
  },
  calendarBtn: {
    height: touchTarget,
    width: touchTarget,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
