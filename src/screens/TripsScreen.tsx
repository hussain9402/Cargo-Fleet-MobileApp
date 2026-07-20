import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useFleetData } from '../context/FleetDataContext';
import { ModuleScreen } from '../components/ModuleScreen';
import { Card, Pill, ProgressBar } from '../components/primitives';
import { can } from '../config/permissions';
import type { ApiTrip } from '../services/fleetService';
import type { Nav } from '../types/navigation';

const statusTone = {
  'in-transit': 'info',
  scheduled: 'neutral',
  completed: 'success',
  delayed: 'danger',
} as const;

interface TripsScreenProps {
  nav?: Nav;
}

export function TripsScreen(_props: TripsScreenProps) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { trips, vehicles, drivers, loading, offline, refresh, setTripStatus } = useFleetData();
  const [busyId, setBusyId] = useState<string | null>(null);

  const canDrive = can(user?.roles, 'trips:drive');
  const canManage = can(user?.roles, 'trips:manage');

  const act = async (trip: ApiTrip, status: ApiTrip['status']) => {
    setBusyId(trip.id);
    try {
      await setTripStatus(trip.id, status);
    } catch {
      // offline banner communicates issues
    } finally {
      setBusyId(null);
    }
  };

  const actionsFor = (trip: ApiTrip) => {
    if (!canDrive && !canManage) return null;
    const buttons: { label: string; status: ApiTrip['status'] }[] = [];
    if (trip.status === 'scheduled') buttons.push({ label: 'Start trip', status: 'in-transit' });
    if (trip.status === 'in-transit') {
      buttons.push({ label: 'Complete', status: 'completed' });
      if (canManage) buttons.push({ label: 'Mark delayed', status: 'delayed' });
    }
    if (trip.status === 'delayed') buttons.push({ label: 'Resume', status: 'in-transit' });
    if (buttons.length === 0) return null;

    return (
      <View style={styles.actions}>
        {buttons.map((b) => (
          <TouchableOpacity
            key={b.status + b.label}
            onPress={() => act(trip, b.status)}
            disabled={busyId === trip.id}
            style={[styles.actionBtn, { borderColor: colors.border }]}
          >
            <Text style={[styles.actionText, { color: colors.primary }]}>
              {busyId === trip.id ? '…' : b.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  return (
    <ModuleScreen
      title="Trips"
      subtitle={`${trips.length} in your scope`}
      loading={loading}
      offline={offline}
      onRefresh={refresh}
    >
      {trips.map((t) => {
        const vehicle = vehicles.find((v) => v.id === t.vehicleId);
        const driver = drivers.find((d) => d.id === t.driverId);
        return (
          <Card key={t.id}>
            <View style={styles.headerRow}>
              <Text style={[styles.ref, { color: colors.foreground }]}>{t.ref}</Text>
              <Pill tone={statusTone[t.status]}>{t.status}</Pill>
            </View>
            <Text style={[styles.route, { color: colors.foreground }]}>
              {t.origin} → {t.destination}
            </Text>
            <Text style={[styles.meta, { color: colors['muted-foreground'] }]}>
              {vehicle?.name ?? 'No vehicle'} · {driver?.name ?? 'Unassigned'} · {t.distance} mi
            </Text>
            <Text style={[styles.meta, { color: colors['muted-foreground'] }]}>
              {t.departAt} → {t.arriveAt} · {t.cargo}
            </Text>
            {t.status !== 'scheduled' && (
              <View style={styles.progressRow}>
                <ProgressBar value={t.progress} style={{ flex: 1 }} />
                <Text style={[styles.meta, { color: colors['muted-foreground'] }]}>{t.progress}%</Text>
              </View>
            )}
            {actionsFor(t)}
          </Card>
        );
      })}
      {trips.length === 0 && (
        <Text style={{ color: colors['muted-foreground'], fontSize: 12 }}>No trips yet.</Text>
      )}
    </ModuleScreen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ref: { fontSize: 13, fontWeight: '600' },
  route: { fontSize: 14, fontWeight: '600', marginTop: 8 },
  meta: { fontSize: 11, marginTop: 4 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' },
  actionBtn: { borderWidth: 1, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 14 },
  actionText: { fontSize: 12, fontWeight: '600' },
});
