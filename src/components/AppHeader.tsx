import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Bell, Menu } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  onOpenMenu: () => void;
  onNotifications?: () => void;
  showNotifications?: boolean;
}

export function AppHeader({
  title,
  subtitle,
  onOpenMenu,
  onNotifications,
  showNotifications = true,
}: AppHeaderProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.bar, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
      <TouchableOpacity
        onPress={onOpenMenu}
        style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
        accessibilityLabel="Open menu"
        accessibilityRole="button"
      >
        <Menu size={18} color={colors.foreground} />
      </TouchableOpacity>

      <View style={styles.titles}>
        <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: colors['muted-foreground'] }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {showNotifications ? (
        <TouchableOpacity
          onPress={onNotifications}
          style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          accessibilityLabel="Notifications"
        >
          <Bell size={16} color={colors.foreground} />
          <View style={[styles.dot, { backgroundColor: colors.destructive }]} />
        </TouchableOpacity>
      ) : (
        <View style={styles.iconBtnPlaceholder} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnPlaceholder: {
    width: 40,
    height: 40,
  },
  titles: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  dot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
