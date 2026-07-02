import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { DEFAULT_PREFS, parsePrefs, PREF_KEYS, Prefs } from './prefs';

interface PrefsContextValue extends Prefs {
  loaded: boolean;
  setPref: <K extends keyof Prefs>(key: K, value: Prefs[K]) => void;
}

const PrefsContext = createContext<PrefsContextValue | null>(null);

export function PrefsProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(PREF_KEYS.startScreen),
      AsyncStorage.getItem(PREF_KEYS.compactList),
      AsyncStorage.getItem(PREF_KEYS.sortOrder),
      AsyncStorage.getItem(PREF_KEYS.currency),
    ]).then(([startScreen, compactList, sortOrder, currency]) => {
      setPrefs(parsePrefs({ startScreen, compactList, sortOrder, currency }));
      setLoaded(true);
    });
  }, []);

  const setPref = <K extends keyof Prefs>(key: K, value: Prefs[K]) => {
    setPrefs((p) => ({ ...p, [key]: value }));
    AsyncStorage.setItem(
      PREF_KEYS[key],
      typeof value === 'boolean' ? (value ? '1' : '0') : String(value)
    );
  };

  const value = useMemo<PrefsContextValue>(
    () => ({ ...prefs, loaded, setPref }),
    [prefs, loaded]
  );

  return (
    <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>
  );
}

export function usePrefs(): PrefsContextValue {
  const ctx = useContext(PrefsContext);
  if (!ctx) throw new Error('usePrefs must be used within PrefsProvider');
  return ctx;
}
