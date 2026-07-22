import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { Card } from './primitives';
import { ScreenSkeleton, type SkeletonVariant } from './Skeleton';

interface ModuleScreenProps {
  /** Optional — app bar already shows the screen name. */
  title?: string;
  subtitle?: string;
  loading?: boolean;
  offline?: boolean;
  onRefresh?: () => void | Promise<void>;
  /** Skeleton layout while loading. Default: list. */
  skeleton?: SkeletonVariant;
  skeletonRows?: number;
  children: React.ReactNode;
}

export function ModuleScreen({
  title,
  subtitle,
  loading,
  offline,
  onRefresh,
  skeleton = 'list',
  skeletonRows,
  children,
}: ModuleScreenProps) {
  const { colors } = useTheme();
  const [pulling, setPulling] = useState(false);

  const handleRefresh = async () => {
    if (!onRefresh) return;
    setPulling(true);
    try {
      await onRefresh();
    } finally {
      setPulling(false);
    }
  };

  // Initial / full load → skeleton. Pull-to-refresh keeps content + native spinner.
  const showSkeleton = !!loading && !pulling;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={pulling}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        ) : undefined
      }
    >
      <View style={styles.content}>
        {title || subtitle ? (
          <View>
            {title ? (
              <Text style={[styles.title, { color: colors.foreground }]}>{title}</Text>
            ) : null}
            {subtitle ? (
              <Text
                style={[
                  styles.subtitle,
                  { color: colors['muted-foreground'], marginTop: title ? 4 : 0 },
                ]}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>
        ) : null}

        {offline && !showSkeleton ? (
          <Card style={{ borderColor: colors.warning }}>
            <Text style={{ color: colors.warning, fontSize: 12 }}>
              Offline — data may be out of date.
            </Text>
          </Card>
        ) : null}

        {showSkeleton ? (
          <ScreenSkeleton variant={skeleton} rows={skeletonRows} />
        ) : (
          children
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 24, gap: 16 },
  title: { fontSize: 20, fontWeight: '600' },
  subtitle: { fontSize: 12 },
});
