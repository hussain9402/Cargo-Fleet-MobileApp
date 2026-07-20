import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Package } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { useFleetData } from '../context/FleetDataContext';
import { ModuleScreen } from '../components/ModuleScreen';
import { Card, Pill, ProgressBar } from '../components/primitives';

const statusTone = {
  'in-transit': 'info',
  scheduled: 'neutral',
  completed: 'success',
  delayed: 'danger',
} as const;

/**
 * Customer / support view: trips presented as trackable shipments.
 */
export function ShipmentsScreen() {
  const { colors } = useTheme();
  const { trips, loading, offline, refresh } = useFleetData();

  const active = trips.filter((t) => t.status !== 'completed');

  return (
    <ModuleScreen
      title="Shipments"
      subtitle={`${active.length} of your shipment(s)`}
      loading={loading}
      offline={offline}
      onRefresh={refresh}
    >
      {trips.map((t) => (
        <Card key={t.id}>
          <View style={styles.headerRow}>
            <View style={styles.titleRow}>
              <Package size={16} color={colors.primary} />
              <Text style={[styles.ref, { color: colors.foreground }]}>{t.ref}</Text>
            </View>
            <Pill tone={statusTone[t.status]}>{t.status}</Pill>
          </View>
          <Text style={[styles.route, { color: colors.foreground }]}>
            {t.origin} → {t.destination}
          </Text>
          <Text style={[styles.meta, { color: colors['muted-foreground'] }]}>
            {t.cargo} · ETA {t.arriveAt}
          </Text>
          <View style={styles.progressRow}>
            <ProgressBar value={t.progress} style={{ flex: 1 }} />
            <Text style={[styles.meta, { color: colors['muted-foreground'] }]}>{t.progress}%</Text>
          </View>
        </Card>
      ))}
      {trips.length === 0 && (
        <Text style={{ color: colors['muted-foreground'], fontSize: 12 }}>No shipments to track.</Text>
      )}
    </ModuleScreen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ref: { fontSize: 13, fontWeight: '600' },
  route: { fontSize: 14, fontWeight: '600', marginTop: 8 },
  meta: { fontSize: 11, marginTop: 4 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
});
