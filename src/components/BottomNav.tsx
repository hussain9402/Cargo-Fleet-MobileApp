import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import type { Tab } from '../types/navigation';
import type { NavEntry } from '../config/navigation';

interface BottomNavProps {
  items: NavEntry[];
  active: Tab;
  onChange: (t: Tab) => void;
  /** When set, shows a center Add button straddling the top of the bar. */
  addVisible?: boolean;
  addLabel?: string;
  onAdd?: () => void;
}

const ADD_SIZE = 56;

export function BottomNav({
  items,
  active,
  onChange,
  addVisible = false,
  addLabel = 'Add',
  onAdd,
}: BottomNavProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const mid = Math.ceil(items.length / 2);
  const left = addVisible ? items.slice(0, mid) : items;
  const right = addVisible ? items.slice(mid) : [];

  const renderItem = (item: NavEntry) => {
    const isActive = item.tab === active;
    const Icon = item.icon;

    return (
      <TouchableOpacity
        key={item.tab}
        onPress={() => onChange(item.tab)}
        style={styles.item}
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
          style={[
            styles.label,
            { color: isActive ? colors.primary : colors['muted-foreground'] },
          ]}
          numberOfLines={1}
        >
          {item.label}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.wrap} pointerEvents="box-none">
      {addVisible ? (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={addLabel}
          onPress={onAdd}
          activeOpacity={0.85}
          style={[
            styles.addBtn,
            {
              backgroundColor: colors.primary,
              top: -(ADD_SIZE / 2),
              marginLeft: -(ADD_SIZE / 2),
            },
          ]}
        >
          <Plus size={26} color={colors['primary-foreground']} strokeWidth={2.5} />
        </TouchableOpacity>
      ) : null}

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
        <View style={styles.row}>
          {left.map(renderItem)}
          {addVisible ? <View style={styles.addSpacer} /> : null}
          {right.map(renderItem)}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
    zIndex: 20,
    overflow: 'visible',
  },
  container: {
    borderTopWidth: 1,
    paddingHorizontal: 8,
    paddingTop: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  item: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
    gap: 4,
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
  addSpacer: {
    width: ADD_SIZE + 8,
  },
  addBtn: {
    position: 'absolute',
    left: '50%',
    zIndex: 30,
    width: ADD_SIZE,
    height: ADD_SIZE,
    borderRadius: ADD_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
});
