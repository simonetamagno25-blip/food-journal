import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  buildPalette,
  DEFAULT_HUE,
  Palette,
  resolveInitialHue,
  ThemeMode,
} from './themes';

const MODE_KEY = 'fj.theme';
const HUE_KEY = 'fj.hue';
const LEGACY_ACCENT_KEY = 'fj.accent';

interface ThemeContextValue {
  palette: Palette;
  mode: ThemeMode;
  setMode: (m: ThemeMode) => void;
  hue: number;
  setHue: (h: number) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>('dark');
  const [hue, setHueState] = useState<number>(DEFAULT_HUE);

  useEffect(() => {
    AsyncStorage.getItem(MODE_KEY).then((v) => {
      if (v === 'dark' || v === 'light') setModeState(v);
    });
    Promise.all([
      AsyncStorage.getItem(HUE_KEY),
      AsyncStorage.getItem(LEGACY_ACCENT_KEY),
    ]).then(([stored, legacy]) => {
      const h = resolveInitialHue(stored, legacy);
      setHueState(h);
      if (stored == null) {
        AsyncStorage.setItem(HUE_KEY, String(h));
        AsyncStorage.removeItem(LEGACY_ACCENT_KEY);
      }
    });
  }, []);

  const setMode = (m: ThemeMode) => {
    setModeState(m);
    AsyncStorage.setItem(MODE_KEY, m);
  };

  const setHue = (h: number) => {
    setHueState(h);
    AsyncStorage.setItem(HUE_KEY, String(h));
  };

  const value = useMemo<ThemeContextValue>(
    () => ({ palette: buildPalette(mode, hue), mode, setMode, hue, setHue }),
    [mode, hue]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
