import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TouchableOpacity } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { borderRadius, spacing } from '../../theme/colors';

interface SettingRowProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  trailing?: React.ReactNode;
  onPress?: () => void;
  danger?: boolean;
  style?: ViewStyle;
}

export function SettingRow({ icon, title, description, trailing, onPress, danger, style }: SettingRowProps) {
  const { colors } = useTheme();

  const content = (
    <>
      {icon && (
        <View
          style={[
            styles.iconContainer,
            {
              backgroundColor: danger ? `${colors.destructive}15` : colors.muted,
            },
          ]}
        >
          {icon}
        </View>
      )}
      <View style={styles.textContainer}>
        <Text style={[styles.title, { color: danger ? colors.destructive : colors.foreground }]}>{title}</Text>
        {description && (
          <Text style={[styles.description, { color: colors['muted-foreground'] }]} numberOfLines={1}>
            {description}
          </Text>
        )}
      </View>
      {trailing}
    </>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        style={[styles.container, style]}
        onPress={onPress}
        activeOpacity={0.7}
      >
        {content}
      </TouchableOpacity>
    );
  }

  return <View style={[styles.container, style]}>{content}</View>;
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 14,
    fontWeight: '500',
  },
  description: {
    fontSize: 12,
    marginTop: 2,
  },
});
