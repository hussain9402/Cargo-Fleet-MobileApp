import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  Animated,
  Dimensions,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LogOut, X } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { ROLE_LABELS } from '../config/permissions';
import type { NavEntry } from '../config/navigation';
import type { AuthUser } from '../types/auth';
import type { Tab } from '../types/navigation';

const DRAWER_WIDTH = Math.min(320, Dimensions.get('window').width * 0.82);

interface AppDrawerProps {
  open: boolean;
  onClose: () => void;
  items: NavEntry[];
  active: Tab;
  user: AuthUser | null;
  onSelect: (tab: Tab) => void;
  onLogout: () => void | Promise<void>;
}

export function AppDrawer({
  open,
  onClose,
  items,
  active,
  user,
  onSelect,
  onLogout,
}: AppDrawerProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const slide = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = React.useState(open);

  useEffect(() => {
    if (open) {
      setMounted(true);
      Animated.parallel([
        Animated.timing(slide, { toValue: 0, duration: 240, useNativeDriver: true }),
        Animated.timing(fade, { toValue: 1, duration: 240, useNativeDriver: true }),
      ]).start();
    } else if (mounted) {
      Animated.parallel([
        Animated.timing(slide, { toValue: -DRAWER_WIDTH, duration: 200, useNativeDriver: true }),
        Animated.timing(fade, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start(({ finished }) => {
        if (finished) setMounted(false);
      });
    }
  }, [open, fade, mounted, slide]);

  if (!mounted) return null;

  const roleLabel = user?.role ? ROLE_LABELS[user.role] : 'Fleet User';
  const initials = (user?.name ?? '?')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose}>
        <Animated.View
          style={[styles.backdrop, { backgroundColor: '#00000088', opacity: fade }]}
        />
      </Pressable>

      <Animated.View
        style={[
          styles.panel,
          {
            width: DRAWER_WIDTH,
            paddingTop: insets.top + 8,
            paddingBottom: insets.bottom + 12,
            backgroundColor: colors.card,
            borderRightColor: colors.border,
            transform: [{ translateX: slide }],
          },
        ]}
      >
        <View style={styles.panelHeader}>
          <Text style={[styles.menuLabel, { color: colors['muted-foreground'] }]}>Menu</Text>
          <TouchableOpacity
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
            accessibilityLabel="Close menu"
          >
            <X size={16} color={colors.foreground} />
          </TouchableOpacity>
        </View>

        <View style={[styles.userCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[styles.userName, { color: colors.foreground }]} numberOfLines={1}>
              {user?.name ?? 'User'}
            </Text>
            <Text style={[styles.userRole, { color: colors['muted-foreground'] }]} numberOfLines={1}>
              {roleLabel}
            </Text>
            {user?.company?.name ? (
              <Text style={[styles.userCompany, { color: colors['muted-foreground'] }]} numberOfLines={1}>
                {user.company.name}
              </Text>
            ) : null}
          </View>
        </View>

        <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
          {items.length === 0 ? (
            <Text style={[styles.empty, { color: colors['muted-foreground'] }]}>
              No extra modules for your role.
            </Text>
          ) : (
            items.map((item) => {
              const Icon = item.icon;
              const isActive = item.tab === active;
              return (
                <TouchableOpacity
                  key={item.tab}
                  onPress={() => {
                    onSelect(item.tab);
                    onClose();
                  }}
                  style={[
                    styles.item,
                    {
                      backgroundColor: isActive ? `${colors.primary}18` : 'transparent',
                      borderColor: isActive ? `${colors.primary}40` : 'transparent',
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.itemIcon,
                      { backgroundColor: isActive ? `${colors.primary}22` : colors.muted },
                    ]}
                  >
                    <Icon size={18} color={isActive ? colors.primary : colors.foreground} />
                  </View>
                  <Text
                    style={[
                      styles.itemLabel,
                      { color: isActive ? colors.primary : colors.foreground },
                    ]}
                  >
                    {item.label}
                  </Text>
                  {item.badge ? (
                    <View style={[styles.badge, { backgroundColor: colors.destructive }]}>
                      <Text style={styles.badgeText}>{item.badge}</Text>
                    </View>
                  ) : null}
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>

        <TouchableOpacity
          onPress={() => {
            onClose();
            void onLogout();
          }}
          style={[styles.logout, { borderColor: colors.border }]}
        >
          <LogOut size={16} color={colors.destructive} />
          <Text style={[styles.logoutText, { color: colors.destructive }]}>Sign out</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  panel: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRightWidth: 1,
    paddingHorizontal: 14,
    zIndex: 20,
    elevation: 16,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 4, height: 0 },
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    paddingHorizontal: 2,
  },
  menuLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  userName: {
    fontSize: 15,
    fontWeight: '700',
  },
  userRole: {
    fontSize: 12,
    marginTop: 1,
  },
  userCompany: {
    fontSize: 11,
    marginTop: 1,
  },
  list: {
    flex: 1,
  },
  empty: {
    fontSize: 13,
    padding: 12,
    textAlign: 'center',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 4,
  },
  itemIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  badge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  logoutText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
