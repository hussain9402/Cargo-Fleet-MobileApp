import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { useFleetData } from '../context/FleetDataContext';
import { ModuleScreen } from '../components/ModuleScreen';
import { Avatar, Card, Pill } from '../components/primitives';

const statusTone = {
  'on-trip': 'success',
  resting: 'warning',
  'off-duty': 'neutral',
} as const;

export function DriversScreen() {
  const { colors } = useTheme();
  const { drivers, vehicles, loading, offline, refresh } = useFleetData();

  return (
    <ModuleScreen
      title="Drivers"
      subtitle={`${drivers.length} team members`}
      loading={loading}
      offline={offline}
      onRefresh={refresh}
    >
      {drivers.map((d) => {
        const vehicle = vehicles.find((v) => v.id === d.vehicleId);
        return (
          <Card key={d.id}>
            <View style={styles.row}>
              <Avatar initials={d.initials || d.name.slice(0, 2).toUpperCase()} size={44} />
              <View style={{ flex: 1 }}>
                <View style={styles.nameRow}>
                  <Text style={[styles.name, { color: colors.foreground }]}>{d.name}</Text>
                  <Pill tone={statusTone[d.status]}>{d.status}</Pill>
                </View>
                <Text style={[styles.meta, { color: colors['muted-foreground'] }]}>
                  {vehicle ? vehicle.name : 'No vehicle'} · Safety {d.safetyScore}
                </Text>
                <Text style={[styles.meta, { color: colors['muted-foreground'] }]}>
                  {d.onTimeRate}% on-time · {d.trips} trips · {d.hoursRemaining}h left
                </Text>
              </View>
            </View>
          </Card>
        );
      })}
      {drivers.length === 0 && (
        <Text style={{ color: colors['muted-foreground'], fontSize: 12 }}>No drivers yet.</Text>
      )}
    </ModuleScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontSize: 14, fontWeight: '600' },
  meta: { fontSize: 11, marginTop: 2 },
});
