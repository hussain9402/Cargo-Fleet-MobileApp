import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import type { Tab } from '../types/navigation';
import type { NavEntry } from '../config/navigation';

interface BottomNavProps {
  items: NavEntry[];
  active: Tab;
  onChange: (t: Tab) => void;
}

export function BottomNav({ items, active, onChange }: BottomNavProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  // When a role has many tabs, allow horizontal scrolling instead of squishing.
  const scrollable = items.length > 5;

  const renderItem = (item: NavEntry) => {
    const isActive = item.tab === active;
    const Icon = item.icon;

    return (
      <TouchableOpacity
        key={item.tab}
        onPress={() => onChange(item.tab)}
        style={[styles.item, scrollable && styles.itemFixed]}
        accessibilityRole="tab"
        accessibilityState={{ selected: isActive }}
      >
        <View style={styles.iconContainer}>
          <Icon size={20} color={isActive ? colors.primary : colors['muted-foreground']} />
          {item.badge ? (
            <View style={[styles.badge, { backgroundColor: colors.destructive }]}>
              <Text style={styles.badgeText}>{item.badge}</Text>
            </View>
          ) : null}
        </View>
        <Text
          style={[styles.label, { color: isActive ? colors.primary : colors['muted-foreground'] }]}
          numberOfLines={1}
        >
          {item.label}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: `${colors.card}F2`,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      {scrollable ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {items.map(renderItem)}
        </ScrollView>
      ) : (
        <View style={styles.row}>{items.map(renderItem)}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    paddingHorizontal: 8,
    paddingTop: 8,
  },
  row: {
    flexDirection: 'row',
  },
  scrollContent: {
    flexDirection: 'row',
    paddingHorizontal: 4,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
    gap: 4,
  },
  itemFixed: {
    flex: 0,
    width: 72,
  },
  iconContainer: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    right: -6,
    top: -6,
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '600',
  },
  label: {
    fontSize: 10,
    fontWeight: '500',
  },
});
