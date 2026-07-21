import React from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, Pressable } from 'react-native';
import type { ComponentType } from 'react';
import { useTheme } from '../theme/ThemeContext';

export type ActionSheetItem = {
  key: string;
  label: string;
  icon?: ComponentType<{ size?: number; color?: string }>;
  destructive?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

type ActionSheetProps = {
  visible: boolean;
  title?: string;
  subtitle?: string;
  items: ActionSheetItem[];
  onClose: () => void;
};

export function ActionSheet({ visible, title, subtitle, items, onClose }: ActionSheetProps) {
  const { colors } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {title || subtitle ? (
            <View style={styles.header}>
              {title ? (
                <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={1}>
                  {title}
                </Text>
              ) : null}
              {subtitle ? (
                <Text style={[styles.subtitle, { color: colors['muted-foreground'] }]} numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
          ) : null}

          {items.map((item, index) => {
            const Icon = item.icon;
            const color = item.destructive ? colors.destructive : colors.foreground;
            return (
              <TouchableOpacity
                key={item.key}
                disabled={item.disabled}
                onPress={() => {
                  onClose();
                  // Let the sheet close first so stacked modals (edit/delete) open cleanly
                  setTimeout(() => item.onPress(), 40);
                }}
                style={[
                  styles.row,
                  index < items.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: colors.border,
                  },
                  item.disabled && { opacity: 0.45 },
                ]}
              >
                {Icon ? <Icon size={18} color={color} /> : null}
                <Text style={[styles.rowLabel, { color }]}>{item.label}</Text>
              </TouchableOpacity>
            );
          })}

          <TouchableOpacity
            onPress={onClose}
            style={[styles.cancel, { backgroundColor: colors.secondary, borderColor: colors.border }]}
          >
            <Text style={[styles.cancelLabel, { color: colors.foreground }]}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sheet: {
    marginHorizontal: 12,
    marginBottom: 16,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    zIndex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  rowLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
  cancel: {
    margin: 10,
    marginTop: 6,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    paddingVertical: 13,
  },
  cancelLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
});
