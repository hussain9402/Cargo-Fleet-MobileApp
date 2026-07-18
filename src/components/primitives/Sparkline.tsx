import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';

interface SparklineProps {
  data: number[];
  labels?: string[];
  height?: number;
  style?: ViewStyle;
}

export function Sparkline({ data, labels, height = 64, style }: SparklineProps) {
  const { colors } = useTheme();
  const max = Math.max(...data);
  const min = Math.min(...data) - 4;

  return (
    <View style={[styles.container, { height }, style]}>
      {data.map((d, i) => {
        const percentage = ((d - min) / (max - min)) * 100;
        const isLast = i === data.length - 1;

        return (
          <View key={i} style={styles.barContainer}>
            <View
              style={[
                styles.bar,
                {
                  height: `${percentage}%`,
                  backgroundColor: isLast ? colors.primary : `${colors.primary}40`,
                },
              ]}
            />
            {labels && <Text style={[styles.label, { color: colors['muted-foreground'] }]}>{labels[i]}</Text>}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  barContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
    height: '100%',
  },
  bar: {
    width: '100%',
    borderRadius: 4,
  },
  label: {
    fontSize: 10,
  },
});
