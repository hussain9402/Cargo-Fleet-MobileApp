import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { useFleetData } from '../context/FleetDataContext';
import { ModuleScreen } from '../components/ModuleScreen';
import { Card, SectionHeader, StatCard } from '../components/primitives';

/** Simple demo cost model derived from live fleet data. */
function estimateFinances(fuelAvg: number, vehicleCount: number, tripCount: number) {
  const fuelCost = Math.round(vehicleCount * (100 - fuelAvg) * 12);
  const maintenanceCost = Math.round(vehicleCount * 480);
  const revenue = Math.round(tripCount * 1850);
  const profit = revenue - fuelCost - maintenanceCost;
  return { fuelCost, maintenanceCost, revenue, profit };
}

export function FinanceScreen() {
  const { colors } = useTheme();
  const { vehicles, trips, summary, loading, offline, refresh } = useFleetData();

  const fuelAvg = vehicles.length
    ? Math.round(vehicles.reduce((s, v) => s + v.fuel, 0) / vehicles.length)
    : 0;
  const { fuelCost, maintenanceCost, revenue, profit } = estimateFinances(
    fuelAvg,
    vehicles.length,
    trips.length,
  );

  const money = (n: number) => `$${n.toLocaleString()}`;

  return (
    <ModuleScreen
      title="Finance"
      subtitle="Revenue & costs from your company fleet"
      loading={loading}
      offline={offline}
      onRefresh={refresh}
    >
      <View style={styles.grid}>
        <StatCard label="Revenue" value={money(revenue)} unit="mo" style={styles.card} />
        <StatCard label="Profit" value={money(profit)} unit="mo" deltaTone={profit >= 0 ? 'up' : 'down'} style={styles.card} />
        <StatCard label="Fuel cost" value={money(fuelCost)} unit="mo" style={styles.card} />
        <StatCard label="Maintenance" value={money(maintenanceCost)} unit="mo" style={styles.card} />
      </View>

      <View>
        <SectionHeader title="Billing" />
        <Card>
          <Text style={[styles.line, { color: colors.foreground }]}>Plan: CargoFleet company</Text>
          <Text style={[styles.line, { color: colors['muted-foreground'] }]}>Status: Active</Text>
          <Text style={[styles.line, { color: colors['muted-foreground'] }]}>
            Fleet size: {summary?.vehicles.total ?? vehicles.length} vehicles (your company)
          </Text>
          <Text style={[styles.line, { color: colors['muted-foreground'] }]}>Billing cycle: monthly</Text>
        </Card>
      </View>
    </ModuleScreen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { width: '47%', flexGrow: 1 },
  line: { fontSize: 13, marginBottom: 6 },
});
