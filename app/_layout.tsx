import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initDatabase } from '../src/db/database';
import { runAutoBackup } from '../src/repositories/autoBackup';
import { I18nProvider } from '../src/i18n/I18nContext';
import { PrefsProvider } from '../src/prefs/PrefsContext';
import { ThemeProvider, useTheme } from '../src/theme/ThemeContext';

function ThemedStack() {
  const { palette, mode } = useTheme();

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(palette.bg);
  }, [palette.bg]);

  return (
    <>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: palette.bg },
          headerTintColor: palette.text,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: palette.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    initDatabase()
      .then(() => runAutoBackup())
      .catch((e) => console.error('DB init failed', e))
      .finally(() => setReady(true));
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <PrefsProvider>
          <I18nProvider>
            {ready ? (
              <ThemedStack />
            ) : (
              <View
                style={{
                  flex: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: '#0E0E10',
                }}
              >
                <ActivityIndicator color="#FF6B3D" />
              </View>
            )}
          </I18nProvider>
          </PrefsProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
