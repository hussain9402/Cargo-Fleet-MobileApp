import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, type DimensionValue, type ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

type BoneProps = {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: ViewStyle;
};

/** Single pulsing placeholder block. */
export function SkeletonBone({ width = '100%', height = 14, radius = 8, style }: BoneProps) {
  const { colors } = useTheme();
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: radius,
          backgroundColor: colors.muted,
          opacity,
        },
        style,
      ]}
    />
  );
}

export type SkeletonVariant =
  | 'list'
  | 'trips'
  | 'dashboard'
  | 'map'
  | 'profile'
  | 'cards'
  | 'detail';

type ScreenSkeletonProps = {
  variant?: SkeletonVariant;
  rows?: number;
};

function ListRowSkeleton() {
  const { colors } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.row}>
        <SkeletonBone width={40} height={40} radius={12} />
        <View style={styles.flex}>
          <SkeletonBone width="55%" height={14} />
          <SkeletonBone width="80%" height={11} style={{ marginTop: 8 }} />
          <SkeletonBone width="45%" height={11} style={{ marginTop: 6 }} />
        </View>
      </View>
      <SkeletonBone width="100%" height={10} style={{ marginTop: 14 }} />
    </View>
  );
}

function TripRowSkeleton() {
  const { colors } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.spaceBetween}>
        <SkeletonBone width="30%" height={13} />
        <SkeletonBone width={64} height={22} radius={11} />
      </View>
      <SkeletonBone width="75%" height={15} style={{ marginTop: 12 }} />
      <SkeletonBone width="90%" height={11} style={{ marginTop: 8 }} />
      <SkeletonBone width="60%" height={11} style={{ marginTop: 6 }} />
      <SkeletonBone width="100%" height={8} radius={4} style={{ marginTop: 12 }} />
    </View>
  );
}

function StatSkeleton() {
  const { colors } = useTheme();
  return (
    <View style={[styles.stat, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <SkeletonBone width="50%" height={11} />
      <SkeletonBone width="40%" height={22} style={{ marginTop: 10 }} />
      <SkeletonBone width="35%" height={10} style={{ marginTop: 8 }} />
    </View>
  );
}

/** Full-screen placeholder layouts used while data loads. */
export function ScreenSkeleton({ variant = 'list', rows = 5 }: ScreenSkeletonProps) {
  const { colors } = useTheme();

  if (variant === 'dashboard') {
    return (
      <View style={styles.wrap}>
        <SkeletonBone width="40%" height={12} />
        <SkeletonBone width="55%" height={20} style={{ marginTop: 8 }} />
        <SkeletonBone width="35%" height={11} style={{ marginTop: 6 }} />
        <View style={styles.statGrid}>
          <StatSkeleton />
          <StatSkeleton />
          <StatSkeleton />
          <StatSkeleton />
        </View>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.row}>
            <SkeletonBone width={32} height={32} radius={16} />
            <View style={styles.flex}>
              <SkeletonBone width="50%" height={13} />
              <SkeletonBone width="90%" height={11} style={{ marginTop: 8 }} />
            </View>
          </View>
        </View>
        <SkeletonBone width="30%" height={14} style={{ marginTop: 4 }} />
        <View style={styles.quickGrid}>
          {[0, 1, 2, 3].map((i) => (
            <View
              key={i}
              style={[styles.quick, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <SkeletonBone width={36} height={36} radius={12} />
              <SkeletonBone width="50%" height={13} style={{ marginLeft: 10, flex: 1 }} />
            </View>
          ))}
        </View>
      </View>
    );
  }

  if (variant === 'map') {
    return (
      <View style={styles.mapWrap}>
        <View style={[styles.mapSearch, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <SkeletonBone width="100%" height={40} radius={12} />
        </View>
        <View style={[styles.mapBody, { backgroundColor: colors.muted }]}>
          <SkeletonBone width={120} height={120} radius={60} style={styles.mapPulse} />
        </View>
        <View style={[styles.mapSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <SkeletonBone width="40%" height={14} />
          <SkeletonBone width="70%" height={12} style={{ marginTop: 10 }} />
          <SkeletonBone width="55%" height={12} style={{ marginTop: 8 }} />
        </View>
      </View>
    );
  }

  if (variant === 'profile') {
    return (
      <View style={styles.wrap}>
        <View style={styles.profileHeader}>
          <SkeletonBone width={64} height={64} radius={32} />
          <View style={[styles.flex, { marginLeft: 14 }]}>
            <SkeletonBone width="60%" height={18} />
            <SkeletonBone width="40%" height={12} style={{ marginTop: 8 }} />
            <SkeletonBone width="50%" height={12} style={{ marginTop: 6 }} />
          </View>
        </View>
        {[0, 1, 2].map((g) => (
          <View
            key={g}
            style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, marginTop: 4 }]}
          >
            <SkeletonBone width="30%" height={12} style={{ marginBottom: 14 }} />
            {[0, 1, 2].map((r) => (
              <View key={r} style={[styles.spaceBetween, { marginBottom: r < 2 ? 16 : 0 }]}>
                <SkeletonBone width="45%" height={14} />
                <SkeletonBone width={40} height={22} radius={11} />
              </View>
            ))}
          </View>
        ))}
      </View>
    );
  }

  if (variant === 'detail') {
    return (
      <View style={styles.wrap}>
        <SkeletonBone width="50%" height={22} />
        <SkeletonBone width="35%" height={12} style={{ marginTop: 8 }} />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <SkeletonBone width="100%" height={14} />
          <SkeletonBone width="85%" height={14} style={{ marginTop: 12 }} />
          <SkeletonBone width="70%" height={14} style={{ marginTop: 12 }} />
          <SkeletonBone width="100%" height={100} radius={12} style={{ marginTop: 16 }} />
        </View>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <SkeletonBone width="40%" height={14} />
          <SkeletonBone width="100%" height={12} style={{ marginTop: 12 }} />
          <SkeletonBone width="90%" height={12} style={{ marginTop: 8 }} />
        </View>
      </View>
    );
  }

  if (variant === 'cards') {
    return (
      <View style={styles.wrap}>
        {Array.from({ length: rows }).map((_, i) => (
          <View
            key={i}
            style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <SkeletonBone width="40%" height={14} />
            <SkeletonBone width="100%" height={11} style={{ marginTop: 12 }} />
            <SkeletonBone width="75%" height={11} style={{ marginTop: 8 }} />
          </View>
        ))}
      </View>
    );
  }

  if (variant === 'trips') {
    return (
      <View style={styles.wrap}>
        <View style={styles.chipRow}>
          {[64, 80, 96, 72, 88].map((w, i) => (
            <SkeletonBone key={i} width={w} height={32} radius={16} />
          ))}
        </View>
        {Array.from({ length: rows }).map((_, i) => (
          <TripRowSkeleton key={i} />
        ))}
      </View>
    );
  }

  // default list
  return (
    <View style={styles.wrap}>
      {Array.from({ length: rows }).map((_, i) => (
        <ListRowSkeleton key={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 16 },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  spaceBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
  },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 16 },
  stat: {
    width: '47%',
    flexGrow: 1,
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
  },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  quick: {
    width: '47%',
    flexGrow: 1,
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  chipRow: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  profileHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  mapWrap: { flex: 1, minHeight: 420 },
  mapSearch: {
    margin: 12,
    borderWidth: 1,
    borderRadius: 14,
    padding: 8,
  },
  mapBody: {
    flex: 1,
    minHeight: 280,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 12,
    borderRadius: 16,
  },
  mapPulse: { opacity: 0.7 },
  mapSheet: {
    margin: 12,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
  },
});
