import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { borderRadius, spacing } from '../../theme/colors';

type DeltaTone = 'up' | 'down' | 'neutral';

interface StatCardProps {
  label: string;
  value: string;
  unit?: string;
  delta?: string;
  deltaTone?: DeltaTone;
  style?: ViewStyle;
}

const deltaColors = {
  up: '#4CAF50',
  down: '#E85D5D',
  neutral: '#8A8A8A',
};

export function StatCard({ label, value, unit, delta, deltaTone = 'neutral', style }: StatCardProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      <Text style={[styles.label, { color: colors['muted-foreground'] }]}>{label}</Text>
      <View style={styles.valueRow}>
        <Text style={[styles.value, { color: colors.foreground }]}>{value}</Text>
        {unit && <Text style={[styles.unit, { color: colors['muted-foreground'] }]}>{unit}</Text>}
      </View>
      {delta && (
        <Text style={[styles.delta, { color: deltaColors[deltaTone] }]}>{delta}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
  },
  label: {
    fontSize: 11,
    fontWeight: '500',
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginTop: 6,
  },
  value: {
    fontSize: 18,
    fontWeight: '600',
  },
  unit: {
    fontSize: 11,
  },
  delta: {
    fontSize: 10,
    fontWeight: '500',
    marginTop: 4,
  },
});
