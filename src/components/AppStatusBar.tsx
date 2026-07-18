import { useEffect } from 'react';
import { Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useTheme } from '../theme/ThemeContext';

export function AppStatusBar() {
  const { theme, colors } = useTheme();

  useEffect(() => {
    if (Platform.OS === 'android') {
      void SystemUI.setBackgroundColorAsync(colors.background);
    }
  }, [colors.background]);

  return (
    <StatusBar
      style={theme === 'dark' ? 'light' : 'dark'}
      backgroundColor={colors.background}
    />
  );
}
