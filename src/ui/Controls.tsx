import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { elevation, hairline, radius, space, touchTarget, type } from '../theme/tokens';

export function Dropdown<T extends string>({
  label,
  value,
  options,
  labelOf,
  onChange,
}: {
  label?: string;
  value: T;
  options: T[];
  labelOf: (v: T) => string;
  onChange: (v: T) => void;
}) {
  const { palette } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View>
      {label ? (
        <Text style={[type.label, styles.fieldLabel, { color: palette.textMuted }]}>
          {label}
        </Text>
      ) : null}
      <Pressable
        onPress={() => setOpen(true)}
        android_ripple={{ color: palette.border }}
        style={[
          styles.dropdown,
          { backgroundColor: palette.surfaceAlt, borderColor: palette.border },
        ]}
      >
        <Text style={[type.bodyStrong, { color: palette.text }]}>{labelOf(value)}</Text>
        <Ionicons name="chevron-down" size={18} color={palette.textMuted} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          style={[styles.backdrop, { backgroundColor: palette.overlay }]}
          onPress={() => setOpen(false)}
        >
          <View
            style={[
              styles.sheet,
              { backgroundColor: palette.elevated },
              elevation(3, palette.shadow),
            ]}
          >
            {options.map((opt, i) => {
              const active = opt === value;
              return (
                <Pressable
                  key={opt}
                  onPress={() => {
                    onChange(opt);
                    setOpen(false);
                  }}
                  android_ripple={{ color: palette.border }}
                  style={[
                    styles.sheetRow,
                    i > 0 && { borderTopWidth: hairline, borderTopColor: palette.divider },
                  ]}
                >
                  <Text
                    style={[
                      active ? type.bodyStrong : type.body,
                      { color: active ? palette.primary : palette.text },
                    ]}
                  >
                    {labelOf(opt)}
                  </Text>
                  {active ? (
                    <Ionicons name="checkmark" size={18} color={palette.primary} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  icon,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'ghost' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const { palette } = useTheme();
  const bg =
    variant === 'primary'
      ? palette.primary
      : variant === 'danger'
      ? palette.danger
      : 'transparent';
  const color =
    variant === 'ghost' ? palette.text : variant === 'danger' ? '#FFFFFF' : palette.primaryText;
  const rippleColor = variant === 'ghost' ? palette.border : 'rgba(255,255,255,0.18)';
  const isBlocked = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isBlocked}
      android_ripple={isBlocked ? undefined : { color: rippleColor }}
      style={({ pressed }) => [
        styles.btn,
        {
          backgroundColor: bg,
          borderColor: variant === 'ghost' ? palette.border : bg,
          opacity: isBlocked ? 0.45 : pressed ? 0.85 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={color} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={color} /> : null}
          <Text style={[type.button, { color }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  multiline,
  error,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'numeric';
  multiline?: boolean;
  error?: string;
}) {
  const { palette } = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error
    ? palette.danger
    : focused
    ? palette.primary
    : palette.border;
  return (
    <View style={styles.fieldWrap}>
      {label ? (
        <Text style={[type.label, styles.fieldLabel, { color: palette.textMuted }]}>
          {label}
        </Text>
      ) : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.textMuted}
        keyboardType={keyboardType}
        multiline={multiline}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          type.body,
          styles.input,
          {
            backgroundColor: palette.surfaceAlt,
            color: palette.text,
            borderColor,
            borderWidth: focused && !error ? 1.5 : 1,
            height: multiline ? 104 : touchTarget,
            paddingTop: multiline ? space.md : 0,
            textAlignVertical: multiline ? 'top' : 'center',
          },
        ]}
      />
      {error ? (
        <Text style={[type.caption, styles.error, { color: palette.danger }]}>{error}</Text>
      ) : null}
    </View>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  labelOf,
}: {
  options: T[];
  value: T | null;
  onChange: (v: T) => void;
  labelOf?: (v: T) => string;
}) {
  const { palette } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.segRow}
    >
      {options.map((opt) => {
        const active = opt === value;
        return (
          <Pressable
            key={String(opt)}
            onPress={() => onChange(opt)}
            android_ripple={{ color: palette.border, borderless: false }}
            style={[
              styles.chip,
              {
                backgroundColor: active ? palette.primary : palette.surfaceAlt,
                borderColor: active ? palette.primary : palette.border,
              },
            ]}
          >
            <Text
              style={[
                type.label,
                { color: active ? palette.primaryText : palette.text },
              ]}
            >
              {labelOf ? labelOf(opt) : String(opt)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  btn: {
    flexDirection: 'row',
    gap: space.sm,
    minHeight: touchTarget,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldWrap: { marginBottom: space.lg },
  fieldLabel: { marginBottom: space.sm },
  input: {
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
  },
  error: { marginTop: space.xs },
  segRow: { gap: space.sm, paddingVertical: 2 },
  chip: {
    minHeight: 36,
    paddingVertical: space.sm,
    paddingHorizontal: space.md + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: space.lg,
    height: touchTarget,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: space.xxl,
  },
  sheet: { borderRadius: radius.lg, overflow: 'hidden' },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: space.lg,
    paddingHorizontal: space.lg,
  },
});
