import { Ionicons } from '@expo/vector-icons';
import { Tabs, useRouter } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useI18n } from '../../src/i18n/I18nContext';
import { usePrefs } from '../../src/prefs/PrefsContext';
import { useTheme } from '../../src/theme/ThemeContext';

export default function TabsLayout() {
  const { palette } = useTheme();
  const { t } = useI18n();
  const { loaded, startScreen } = usePrefs();
  const router = useRouter();
  const redirected = useRef(false);

  // Land on the user's preferred start screen, once per app launch.
  useEffect(() => {
    if (loaded && startScreen === 'places' && !redirected.current) {
      redirected.current = true;
      router.replace('/(tabs)/places');
    }
  }, [loaded, startScreen, router]);

  return (
    <Tabs
      screenOptions={{
        headerStyle: {
          backgroundColor: palette.bg,
          borderBottomWidth: 0,
          shadowColor: 'transparent',
          elevation: 0,
        },
        headerTintColor: palette.text,
        headerTitleStyle: { fontWeight: '800', fontSize: 22, letterSpacing: -0.4 },
        headerRight: () => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('settings')}
            hitSlop={12}
            onPress={() => router.push('/settings')}
            style={({ pressed }) => ({
              paddingHorizontal: 16,
              paddingVertical: 6,
              opacity: pressed ? 0.5 : 1,
            })}
          >
            <Ionicons name="settings-outline" size={23} color={palette.text} />
          </Pressable>
        ),
        tabBarStyle: {
          backgroundColor: palette.surface,
          borderTopColor: palette.divider,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: 64,
          paddingTop: 6,
          paddingBottom: 8,
        },
        tabBarItemStyle: { paddingVertical: 4 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.2 },
        tabBarActiveTintColor: palette.primary,
        tabBarInactiveTintColor: palette.textMuted,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('dashboard'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="stats-chart" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="places"
        options={{
          title: t('places'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="restaurant" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="dishes"
        options={{
          title: t('dishes'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="fast-food" color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
