import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Wrench } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useFleetData } from '../context/FleetDataContext';
import { ModuleScreen } from '../components/ModuleScreen';
import { Card, StatusBadge } from '../components/primitives';
import { can } from '../config/permissions';

export function MaintenanceScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { vehicles, loading, offline, refresh, setVehicleStatus } = useFleetData();
  const [busyId, setBusyId] = useState<string | null>(null);

  const canManage = can(user?.roles, 'maintenance:manage') || can(user?.roles, 'vehicles:maintenance');
  const canReport = can(user?.roles, 'maintenance:report');

  // Needs attention: in maintenance, low health, or overdue service.
  const needsService = vehicles.filter(
    (v) => v.status === 'maintenance' || v.health < 70 || v.nextService.toLowerCase().includes('overdue'),
  );

  const markService = async (id: string, done: boolean) => {
    setBusyId(id);
    try {
      await setVehicleStatus(id, done ? 'idle' : 'maintenance');
    } catch {
      // ignore
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ModuleScreen
      title="Maintenance"
      subtitle={`${needsService.length} vehicle(s) need attention`}
      loading={loading}
      offline={offline}
      onRefresh={refresh}
    >
      {needsService.map((v) => (
        <Card key={v.id}>
          <View style={styles.row}>
            <View style={[styles.icon, { backgroundColor: colors.muted }]}>
              <Wrench size={16} color={colors['muted-foreground']} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.nameRow}>
                <Text style={[styles.name, { color: colors.foreground }]}>{v.name}</Text>
                <StatusBadge status={v.status} />
              </View>
              <Text style={[styles.meta, { color: colors['muted-foreground'] }]}>
                Health {v.health}% · {v.nextService || 'schedule unknown'}
              </Text>
            </View>
          </View>

          {canManage && (
            <View style={styles.actions}>
              <TouchableOpacity
                onPress={() => markService(v.id, false)}
                disabled={busyId === v.id}
                style={[styles.actionBtn, { borderColor: colors.border }]}
              >
                <Text style={[styles.actionText, { color: colors.warning }]}>Send to bay</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => markService(v.id, true)}
                disabled={busyId === v.id}
                style={[styles.actionBtn, { borderColor: colors.border }]}
              >
                <Text style={[styles.actionText, { color: colors.success }]}>Mark serviced</Text>
              </TouchableOpacity>
            </View>
          )}
          {canReport && !canManage && (
            <Text style={[styles.meta, { color: colors.primary, marginTop: 10 }]}>
              Tap to report an issue with this vehicle to maintenance.
            </Text>
          )}
        </Card>
      ))}
      {needsService.length === 0 && (
        <Text style={{ color: colors['muted-foreground'], fontSize: 12 }}>
          All vehicles are healthy. Nothing needs servicing.
        </Text>
      )}
    </ModuleScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  icon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontSize: 14, fontWeight: '600' },
  meta: { fontSize: 11, marginTop: 4 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  actionBtn: { borderWidth: 1, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 14 },
  actionText: { fontSize: 12, fontWeight: '600' },
});
