import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import * as SecureStore from 'expo-secure-store';
import { devWarn } from '../utils/devLog';

const THEME_KEY = 'cargo_pref_theme';
const LIVE_LOCATION_KEY = 'cargo_pref_live_location';
const PUSH_ALERTS_KEY = 'cargo_pref_push_alerts';
const CRITICAL_ONLY_KEY = 'cargo_pref_critical_only';

type ThemePref = 'light' | 'dark';

type PreferencesContextType = {
  ready: boolean;
  theme: ThemePref;
  setTheme: (theme: ThemePref) => void;
  toggleTheme: () => void;
  liveLocationSharing: boolean;
  setLiveLocationSharing: (value: boolean) => void;
  pushAlerts: boolean;
  setPushAlerts: (value: boolean) => void;
  criticalOnly: boolean;
  setCriticalOnly: (value: boolean) => void;
};

const PreferencesContext = createContext<PreferencesContextType | undefined>(undefined);

const memory = new Map<string, string>();

async function readPref(key: string): Promise<string | null> {
  try {
    if (await SecureStore.isAvailableAsync()) {
      const v = await SecureStore.getItemAsync(key);
      if (v != null) return v;
    }
  } catch (err) {
    devWarn(`pref read ${key}`, err);
  }
  return memory.get(key) ?? null;
}

async function writePref(key: string, value: string) {
  memory.set(key, value);
  try {
    if (await SecureStore.isAvailableAsync()) {
      await SecureStore.setItemAsync(key, value);
    }
  } catch (err) {
    devWarn(`pref write ${key}`, err);
  }
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [theme, setThemeState] = useState<ThemePref>('dark');
  const [liveLocationSharing, setLiveLocationState] = useState(true);
  const [pushAlerts, setPushAlertsState] = useState(true);
  const [criticalOnly, setCriticalOnlyState] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [t, live, push, critical] = await Promise.all([
        readPref(THEME_KEY),
        readPref(LIVE_LOCATION_KEY),
        readPref(PUSH_ALERTS_KEY),
        readPref(CRITICAL_ONLY_KEY),
      ]);
      if (cancelled) return;
      if (t === 'light' || t === 'dark') setThemeState(t);
      if (live === '0' || live === '1') setLiveLocationState(live === '1');
      if (push === '0' || push === '1') setPushAlertsState(push === '1');
      if (critical === '0' || critical === '1') setCriticalOnlyState(critical === '1');
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setTheme = useCallback((next: ThemePref) => {
    setThemeState(next);
    void writePref(THEME_KEY, next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      void writePref(THEME_KEY, next);
      return next;
    });
  }, []);

  const setLiveLocationSharing = useCallback((value: boolean) => {
    setLiveLocationState(value);
    void writePref(LIVE_LOCATION_KEY, value ? '1' : '0');
  }, []);

  const setPushAlerts = useCallback((value: boolean) => {
    setPushAlertsState(value);
    void writePref(PUSH_ALERTS_KEY, value ? '1' : '0');
  }, []);

  const setCriticalOnly = useCallback((value: boolean) => {
    setCriticalOnlyState(value);
    void writePref(CRITICAL_ONLY_KEY, value ? '1' : '0');
  }, []);

  const value = useMemo(
    () => ({
      ready,
      theme,
      setTheme,
      toggleTheme,
      liveLocationSharing,
      setLiveLocationSharing,
      pushAlerts,
      setPushAlerts,
      criticalOnly,
      setCriticalOnly,
    }),
    [
      ready,
      theme,
      setTheme,
      toggleTheme,
      liveLocationSharing,
      setLiveLocationSharing,
      pushAlerts,
      setPushAlerts,
      criticalOnly,
      setCriticalOnly,
    ],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used within PreferencesProvider');
  return ctx;
}
