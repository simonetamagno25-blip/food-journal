import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { localYMD, parseYMD } from '../domain/dates';
import { useTheme } from '../theme/ThemeContext';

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
  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, { color: palette.textMuted }]}>{label}</Text>
      <View style={styles.row}>
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={palette.textMuted}
          style={[
            styles.input,
            {
              backgroundColor: palette.surfaceAlt,
              color: palette.text,
              borderColor: palette.border,
            },
          ]}
        />
        <Pressable
          onPress={() => setShowPicker(true)}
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
  wrap: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    height: 48,
  },
  calendarBtn: {
    height: 48,
    width: 48,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
