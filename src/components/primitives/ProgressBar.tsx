import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';

interface ProgressBarProps {
  value: number;
  style?: ViewStyle;
}

export function ProgressBar({ value, style }: ProgressBarProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.muted }, style]}>
      <View
        style={[
          styles.fill,
          {
            backgroundColor: colors.primary,
            width: `${value}%`,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
});
