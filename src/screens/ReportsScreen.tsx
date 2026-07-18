import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useFleetData } from '../context/FleetDataContext';
import { ModuleScreen } from '../components/ModuleScreen';
import { Card, SectionHeader } from '../components/primitives';
import { can } from '../config/permissions';

export function ReportsScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { summary, vehicles, drivers, trips, loading, offline, refresh } = useFleetData();

  const sections: { title: string; visible: boolean; rows: [string, string][] }[] = [
    {
      title: 'Fleet report',
      visible: can(user?.roles, 'reports:fleet'),
      rows: [
        ['Total vehicles', `${summary?.vehicles.total ?? vehicles.length}`],
        ['Moving now', `${summary?.vehicles.moving ?? 0}`],
        ['In maintenance', `${summary?.vehicles.maintenance ?? 0}`],
        ['Avg fleet health', `${summary?.fleetHealth ?? 0}%`],
      ],
    },
    {
      title: 'Driver report',
      visible: can(user?.roles, 'reports:driver'),
      rows: [
        ['Total drivers', `${summary?.drivers.total ?? drivers.length}`],
        ['On trip', `${summary?.drivers.onTrip ?? 0}`],
        ['Resting', `${summary?.drivers.resting ?? 0}`],
        ['Avg on-time', drivers.length ? `${Math.round(drivers.reduce((s, d) => s + d.onTimeRate, 0) / drivers.length)}%` : '—'],
      ],
    },
    {
      title: 'Maintenance report',
      visible: can(user?.roles, 'reports:maintenance'),
      rows: [
        ['Vehicles in service', `${vehicles.filter((v) => v.status === 'maintenance').length}`],
        ['Low health (<70%)', `${vehicles.filter((v) => v.health < 70).length}`],
      ],
    },
    {
      title: 'Finance report',
      visible: can(user?.roles, 'reports:finance'),
      rows: [
        ['Trips (billable)', `${trips.length}`],
        ['Completed', `${summary?.trips.completed ?? 0}`],
      ],
    },
  ];

  const visible = sections.filter((s) => s.visible);

  return (
    <ModuleScreen
      title="Reports"
      subtitle="Live snapshots for your role"
      loading={loading}
      offline={offline}
      onRefresh={refresh}
    >
      {visible.map((section) => (
        <View key={section.title}>
          <SectionHeader title={section.title} />
          <Card>
            {section.rows.map(([label, value]) => (
              <View key={label} style={styles.row}>
                <Text style={[styles.label, { color: colors['muted-foreground'] }]}>{label}</Text>
                <Text style={[styles.value, { color: colors.foreground }]}>{value}</Text>
              </View>
            ))}
          </Card>
        </View>
      ))}
      {visible.length === 0 && (
        <Text style={{ color: colors['muted-foreground'], fontSize: 12 }}>
          No reports available for your role.
        </Text>
      )}
    </ModuleScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  label: { fontSize: 12 },
  value: { fontSize: 13, fontWeight: '600' },
});
