import React from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { Card } from './primitives';

interface ModuleScreenProps {
  /** Optional — app bar already shows the screen name. */
  title?: string;
  subtitle?: string;
  loading?: boolean;
  offline?: boolean;
  onRefresh?: () => void;
  children: React.ReactNode;
}

export function ModuleScreen({ title, subtitle, loading, offline, onRefresh, children }: ModuleScreenProps) {
  const { colors } = useTheme();

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? <RefreshControl refreshing={!!loading} onRefresh={onRefresh} tintColor={colors.primary} /> : undefined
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

        {offline ? (
          <Card style={{ borderColor: colors.warning }}>
            <Text style={{ color: colors.warning, fontSize: 12 }}>
              Offline — data may be out of date.
            </Text>
          </Card>
        ) : null}

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.primary} />
          </View>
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
  loading: { paddingVertical: 40, alignItems: 'center' },
});
