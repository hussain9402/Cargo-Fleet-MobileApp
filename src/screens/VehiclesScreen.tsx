import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Fuel, Gauge, Navigation } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useFleetData } from '../context/FleetDataContext';
import { ModuleScreen } from '../components/ModuleScreen';
import { Card, StatusBadge } from '../components/primitives';
import { can } from '../config/permissions';
import type { ApiVehicle } from '../services/fleetService';

const NEXT_STATUS: Record<ApiVehicle['status'], ApiVehicle['status']> = {
  moving: 'idle',
  idle: 'maintenance',
  maintenance: 'offline',
  offline: 'moving',
};

export function VehiclesScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { vehicles, drivers, loading, offline, refresh, setVehicleStatus } = useFleetData();
  const [busyId, setBusyId] = useState<string | null>(null);

  const canManage = can(user?.roles, 'vehicles:manage') || can(user?.roles, 'vehicles:maintenance');

  const cycleStatus = async (v: ApiVehicle) => {
    setBusyId(v.id);
    try {
      await setVehicleStatus(v.id, NEXT_STATUS[v.status]);
    } catch {
      // swallow — offline banner already communicates connectivity issues
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ModuleScreen
      title="Vehicles"
      subtitle={`${vehicles.length} in your fleet`}
      loading={loading}
      offline={offline}
      onRefresh={refresh}
    >
      {vehicles.map((v) => {
        const driver = drivers.find((d) => d.id === v.driverId);
        return (
          <Card key={v.id}>
            <View style={styles.row}>
              <View style={[styles.icon, { backgroundColor: colors.muted }]}>
                <Navigation size={16} color={colors['muted-foreground']} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.nameRow}>
                  <Text style={[styles.name, { color: colors.foreground }]}>{v.name}</Text>
                  <StatusBadge status={v.status} />
                </View>
                <Text style={[styles.meta, { color: colors['muted-foreground'] }]} numberOfLines={1}>
                  {v.plate} · {v.model}
                </Text>
                <Text style={[styles.meta, { color: colors['muted-foreground'] }]} numberOfLines={1}>
                  {driver ? driver.name : 'Unassigned'} · {v.location || '—'}
                </Text>
              </View>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.stat}>
                <Fuel size={12} color={colors['muted-foreground']} />
                <Text style={[styles.statText, { color: colors['muted-foreground'] }]}>{v.fuel}%</Text>
              </View>
              <View style={styles.stat}>
                <Gauge size={12} color={colors['muted-foreground']} />
                <Text style={[styles.statText, { color: colors['muted-foreground'] }]}>
                  Health {v.health}%
                </Text>
              </View>
              <Text style={[styles.statText, { color: colors['muted-foreground'] }]}>
                Service: {v.nextService || '—'}
              </Text>
            </View>

            {canManage && (
              <TouchableOpacity
                onPress={() => cycleStatus(v)}
                disabled={busyId === v.id}
                style={[styles.actionBtn, { borderColor: colors.border }]}
              >
                <Text style={[styles.actionText, { color: colors.primary }]}>
                  {busyId === v.id ? 'Updating…' : `Set to ${NEXT_STATUS[v.status]}`}
                </Text>
              </TouchableOpacity>
            )}
          </Card>
        );
      })}
      {vehicles.length === 0 && (
        <Text style={{ color: colors['muted-foreground'], fontSize: 12 }}>No vehicles yet.</Text>
      )}
    </ModuleScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  icon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontSize: 14, fontWeight: '600' },
  meta: { fontSize: 11, marginTop: 2 },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 12, flexWrap: 'wrap' },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statText: { fontSize: 11 },
  actionBtn: { marginTop: 12, borderWidth: 1, borderRadius: 10, paddingVertical: 8, alignItems: 'center' },
  actionText: { fontSize: 12, fontWeight: '600' },
});
