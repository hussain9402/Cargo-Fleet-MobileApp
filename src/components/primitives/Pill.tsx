import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { borderRadius } from '../../theme/colors';

type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

interface PillProps {
  children: React.ReactNode;
  tone?: Tone;
  style?: ViewStyle;
}

const toneConfig = {
  neutral: { bgColor: '#F5F5F5', textColor: '#8A8A8A' },
  success: { bgColor: 'rgba(76, 175, 80, 0.1)', textColor: '#4CAF50' },
  warning: { bgColor: 'rgba(255, 152, 0, 0.1)', textColor: '#FF9800' },
  danger: { bgColor: 'rgba(232, 93, 93, 0.1)', textColor: '#E85D5D' },
  info: { bgColor: '#EDF0F5', textColor: '#6B6B8A' },
};

export function Pill({ children, tone = 'neutral', style }: PillProps) {
  const config = toneConfig[tone];

  return (
    <View style={[styles.container, { backgroundColor: config.bgColor }, style]}>
      <Text style={[styles.text, { color: config.textColor }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  text: {
    fontSize: 10,
    fontWeight: '500',
  },
});
