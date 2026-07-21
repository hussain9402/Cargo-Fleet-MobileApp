import React, { createContext, useContext, useMemo, type ReactNode } from 'react';
import { colors } from './colors';
import { usePreferences } from '../context/PreferencesContext';

type Theme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  colors: typeof colors.light;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

/** Reads persisted theme from PreferencesProvider. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const { theme, toggleTheme, setTheme } = usePreferences();

  const value = useMemo(
    () => ({
      theme,
      toggleTheme,
      setTheme,
      colors: colors[theme],
    }),
    [theme, toggleTheme, setTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
}
