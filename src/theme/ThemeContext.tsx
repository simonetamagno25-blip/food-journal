import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { DEFAULT_ACCENT, Palette, ThemeMode, palettes } from './themes';

const MODE_KEY = 'fj.theme';
const ACCENT_KEY = 'fj.accent';

interface ThemeContextValue {
  palette: Palette;
  mode: ThemeMode;
  setMode: (m: ThemeMode) => void;
  accent: string;
  setAccent: (c: string) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>('dark');
  const [accent, setAccentState] = useState<string>(DEFAULT_ACCENT);

  useEffect(() => {
    AsyncStorage.getItem(MODE_KEY).then((v) => {
      if (v === 'dark' || v === 'light') setModeState(v);
    });
    AsyncStorage.getItem(ACCENT_KEY).then((v) => {
      if (v) setAccentState(v);
    });
  }, []);

  const setMode = (m: ThemeMode) => {
    setModeState(m);
    AsyncStorage.setItem(MODE_KEY, m);
  };

  const setAccent = (c: string) => {
    setAccentState(c);
    AsyncStorage.setItem(ACCENT_KEY, c);
  };

  const value = useMemo<ThemeContextValue>(() => {
    const base = palettes[mode];
    return {
      palette: { ...base, primary: accent },
      mode,
      setMode,
      accent,
      setAccent,
    };
  }, [mode, accent]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
