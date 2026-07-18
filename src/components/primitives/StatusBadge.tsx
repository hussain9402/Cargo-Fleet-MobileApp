import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { borderRadius, spacing } from '../../theme/colors';

type VehicleStatus = 'moving' | 'idle' | 'maintenance' | 'offline';

interface StatusBadgeProps {
  status: VehicleStatus;
  style?: ViewStyle;
}

const statusConfig = {
  moving: {
    label: 'Moving',
    dotColor: '#4CAF50',
    textColor: '#4CAF50',
    bgColor: 'rgba(76, 175, 80, 0.1)',
  },
  idle: {
    label: 'Idle',
    dotColor: '#FF9800',
    textColor: '#FF9800',
    bgColor: 'rgba(255, 152, 0, 0.1)',
  },
  maintenance: {
    label: 'Maintenance',
    dotColor: '#E85D5D',
    textColor: '#E85D5D',
    bgColor: 'rgba(232, 93, 93, 0.1)',
  },
  offline: {
    label: 'Offline',
    dotColor: '#8A8A8A',
    textColor: '#8A8A8A',
    bgColor: '#F5F5F5',
  },
};

export function StatusBadge({ status, style }: StatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <View style={[styles.container, { backgroundColor: config.bgColor }, style]}>
      <View style={[styles.dot, { backgroundColor: config.dotColor }]} />
      <Text style={[styles.text, { color: config.textColor }]}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontSize: 11,
    fontWeight: '500',
  },
});
