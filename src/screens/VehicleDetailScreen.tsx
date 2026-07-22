import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { ChevronLeft, ChevronRight, Fuel, Gauge, MapPin, MoreHorizontal, Phone, Truck, Wrench } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { useFleetData } from '../context/FleetDataContext';
import { Avatar, Card, HealthRing, StatusBadge } from '../components/primitives';
import { ScreenSkeleton } from '../components/Skeleton';
import type { Nav } from '../types/navigation';

interface VehicleDetailScreenProps {
  id: string;
  nav: Nav;
  onBack: () => void;
}

export function VehicleDetailScreen({ id, nav, onBack }: VehicleDetailScreenProps) {
  const { colors } = useTheme();
  const { getVehicle, getDriver, loading } = useFleetData();
  const vehicle = getVehicle(id);
  if (!vehicle) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={onBack} style={styles.headerButton} accessibilityLabel="Back">
            <ChevronLeft size={20} color={colors.foreground} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Vehicle</Text>
          <View style={styles.headerButton} />
        </View>
        {loading ? (
          <View style={{ padding: 16 }}>
            <ScreenSkeleton variant="detail" />
          </View>
        ) : (
          <Text style={{ color: colors['muted-foreground'], padding: 16, fontSize: 13 }}>
            This vehicle is not in your account scope.
          </Text>
        )}
      </View>
    );
  }
  const driver = getDriver(vehicle.driverId);

  const metrics = [
    { icon: Gauge, label: 'Speed', value: `${vehicle.speed} mph` },
    { icon: Fuel, label: 'Fuel', value: `${vehicle.fuel}%` },
    { icon: MapPin, label: 'ETA', value: vehicle.etaMinutes ? `${vehicle.etaMinutes} min` : '—' },
    { icon: Truck, label: 'Odometer', value: `${vehicle.odometer.toLocaleString()} mi` },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={onBack} style={styles.headerButton} accessibilityLabel="Back">
          <ChevronLeft size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>{vehicle.name}</Text>
        <TouchableOpacity style={styles.headerButton} accessibilityLabel="More options">
          <MoreHorizontal size={20} color={colors.foreground} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Identity */}
          <View style={styles.identity}>
            <View style={[styles.vehicleIcon, { backgroundColor: colors.muted }]}>
              <Truck size={24} color={colors['muted-foreground']} />
            </View>
            <View style={styles.identityText}>
              <View style={styles.identityNameRow}>
                <Text style={[styles.identityName, { color: colors.foreground }]}>{vehicle.name}</Text>
                <StatusBadge status={vehicle.status} />
              </View>
              <Text style={[styles.identityDetails, { color: colors['muted-foreground'] }]} numberOfLines={1}>
                {vehicle.model} · {vehicle.plate}
              </Text>
            </View>
          </View>

          {/* Route card */}
          <Card style={[styles.routeCard, { backgroundColor: colors.accent }]}>
            <Text style={[styles.routeLabel, { color: colors['muted-foreground'] }]}>Current route</Text>
            <View style={styles.routeLocation}>
              <Text style={[styles.routeText, { color: colors.foreground }]}>{vehicle.location}</Text>
            </View>
            <View style={styles.routeDestination}>
              <MapPin size={14} color={colors['muted-foreground']} />
              <Text style={[styles.routeDestinationText, { color: colors['muted-foreground'] }]}>
                Heading to {vehicle.destination === '—' ? 'no active destination' : vehicle.destination}
              </Text>
            </View>
          </Card>

          {/* Live metrics */}
          <View style={styles.metricsGrid}>
            {metrics.map((m) => (
              <View key={m.label} style={[styles.metricCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.metricHeader}>
                  <m.icon size={16} color={colors['muted-foreground']} />
                  <Text style={[styles.metricLabel, { color: colors['muted-foreground'] }]}>{m.label}</Text>
                </View>
                <Text style={[styles.metricValue, { color: colors.foreground }]}>{m.value}</Text>
              </View>
            ))}
          </View>

          {/* Health */}
          <Card>
            <View style={styles.healthContent}>
              <HealthRing value={vehicle.health} size={56} />
              <View style={styles.healthText}>
                <Text style={[styles.healthTitle, { color: colors.foreground }]}>Vehicle health</Text>
                <Text style={[styles.healthDescription, { color: colors['muted-foreground'] }]}>
                  {vehicle.health >= 80
                    ? 'All systems nominal.'
                    : vehicle.health >= 60
                      ? 'Minor issues flagged by diagnostics.'
                      : 'Engine fault — service required.'}
                </Text>
              </View>
            </View>
            <View style={[styles.serviceRow, { backgroundColor: `${colors.muted}60` }]}>
              <View style={styles.serviceLabel}>
                <Wrench size={16} color={colors['muted-foreground']} />
                <Text style={[styles.serviceLabelText, { color: colors['muted-foreground'] }]}>Next service</Text>
              </View>
              <Text style={[styles.serviceValue, { color: colors.foreground }]}>{vehicle.nextService}</Text>
            </View>
          </Card>

          {/* Driver */}
          {driver && (
            <View>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Assigned driver</Text>
              <Card onPress={() => nav.openDriver(driver.id)} style={styles.driverCard}>
                <View style={styles.driverContent}>
                  <Avatar initials={driver.initials} size={40} />
                  <View style={styles.driverInfo}>
                    <Text style={[styles.driverName, { color: colors.foreground }]}>{driver.name}</Text>
                    <Text style={[styles.driverDetails, { color: colors['muted-foreground'] }]}>
                      Safety score {driver.safetyScore} · {driver.trips} trips
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => {}}
                    style={[styles.callButton, { borderColor: colors.border }]}
                    accessibilityLabel={`Call ${driver.name}`}
                  >
                    <Phone size={16} color={colors.foreground} />
                  </TouchableOpacity>
                  <ChevronRight size={16} color={colors['muted-foreground']} />
                </View>
              </Card>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 24,
    gap: 20,
  },
  identity: {
    flexDirection: 'row',
    gap: 12,
  },
  vehicleIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityText: {
    flex: 1,
  },
  identityNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  identityName: {
    fontSize: 16,
    fontWeight: '600',
  },
  identityDetails: {
    fontSize: 11,
    marginTop: 2,
  },
  routeCard: {
    borderWidth: 1,
  },
  routeLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  routeLocation: {
    marginTop: 8,
  },
  routeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  routeDestination: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  routeDestinationText: {
    fontSize: 11,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metricCard: {
    flex: 1,
    minWidth: '45%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 6,
  },
  healthContent: {
    flexDirection: 'row',
    gap: 16,
  },
  healthText: {
    flex: 1,
  },
  healthTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  healthDescription: {
    fontSize: 11,
    marginTop: 2,
  },
  serviceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12,
  },
  serviceLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  serviceLabelText: {
    fontSize: 11,
  },
  serviceValue: {
    fontSize: 11,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 10,
  },
  driverCard: {
    padding: 14,
  },
  driverContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  driverInfo: {
    flex: 1,
  },
  driverName: {
    fontSize: 13,
    fontWeight: '600',
  },
  driverDetails: {
    fontSize: 11,
  },
  callButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
