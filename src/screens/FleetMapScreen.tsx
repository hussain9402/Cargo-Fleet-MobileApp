import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Layers, Locate, Search, Truck, X } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { fleetImages } from '../assets/images';
import { FleetImage } from '../components/FleetImage';
import { vehicles, getDriver } from '../data/mockData';
import type { VehicleStatus } from '../data/types';
import { StatusBadge } from '../components/primitives';
import type { Nav } from '../types/navigation';

const pinColor: Record<VehicleStatus, { bgColor: string; textColor: string }> = {
  moving: { bgColor: '#4CAF50', textColor: '#FFFFFF' },
  idle: { bgColor: '#FF9800', textColor: '#FFFFFF' },
  maintenance: { bgColor: '#E85D5D', textColor: '#FFFFFF' },
  offline: { bgColor: '#8A8A8A', textColor: '#FFFFFF' },
};

interface FleetMapScreenProps {
  nav: Nav;
}

export function FleetMapScreen({ nav }: FleetMapScreenProps) {
  const { colors, theme } = useTheme();
  const [selected, setSelected] = useState<string | null>('v1');
  const active = vehicles.find((v) => v.id === selected) ?? null;
  const activeDriver = active ? getDriver(active.driverId) : undefined;

  return (
    <View style={[styles.container, { backgroundColor: colors.muted }]}>
      <FleetImage
        source={theme === 'dark' ? fleetImages.mapDark : fleetImages.mapLight}
        label={theme === 'dark' ? 'map-dark' : 'map-light'}
        style={styles.mapImage}
        contentFit="cover"
      />
      <View style={[styles.mapOverlay, { backgroundColor: theme === 'dark' ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.1)' }]} />

      {/* Top controls */}
      <View style={styles.topControls}>
        <View style={[styles.searchBar, { backgroundColor: `${colors.card}F2`, borderColor: colors.border }]}>
          <Search size={16} color={colors['muted-foreground']} />
          <TextInput
            placeholder="Search vehicles, drivers, routes"
            placeholderTextColor={colors['muted-foreground']}
            style={[styles.searchInput, { color: colors.foreground }]}
          />
        </View>
        <View style={styles.filterButtons}>
          {(['All', 'Moving', 'Idle', 'Maintenance'] as const).map((f, i) => (
            <TouchableOpacity
              key={f}
              style={[
                styles.filterButton,
                i === 0
                  ? { backgroundColor: colors.foreground }
                  : { backgroundColor: `${colors.card}F2`, borderColor: colors.border },
              ]}
            >
              <Text
                style={[
                  styles.filterButtonText,
                  i === 0 ? { color: colors.background } : { color: colors['muted-foreground'] },
                ]}
              >
                {f}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Map action buttons */}
      <View style={styles.mapActions}>
        <TouchableOpacity
          style={[styles.mapActionButton, { backgroundColor: `${colors.card}F2`, borderColor: colors.border }]}
          accessibilityLabel="Map layers"
        >
          <Layers size={16} color={colors.foreground} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.mapActionButton, { backgroundColor: `${colors.card}F2`, borderColor: colors.border }]}
          accessibilityLabel="Recenter"
        >
          <Locate size={16} color={colors.foreground} />
        </TouchableOpacity>
      </View>

      {/* Pins */}
      {vehicles.map((v) => {
        const isActive = v.id === selected;
        const color = pinColor[v.status];

        return (
          <TouchableOpacity
            key={v.id}
            onPress={() => setSelected(v.id)}
            style={[styles.pin, { left: `${v.x}%`, top: `${v.y}%` }]}
            accessibilityLabel={`${v.name} on map`}
          >
            <View
              style={[
                styles.pinDot,
                {
                  backgroundColor: color.bgColor,
                  width: isActive ? 36 : 28,
                  height: isActive ? 36 : 28,
                  transform: [{ scale: isActive ? 1.1 : 1 }],
                },
              ]}
            >
              <Truck size={isActive ? 16 : 14} color={color.textColor} />
            </View>
            {isActive && (
              <View style={[styles.pinLabel, { backgroundColor: colors.foreground }]}>
                <Text style={[styles.pinLabelText, { color: colors.background }]}>{v.name}</Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}

      {/* Selected vehicle sheet */}
      {active && (
        <View style={styles.vehicleSheet}>
          <View style={[styles.sheetContent, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.sheetHeader}>
              <View style={styles.sheetVehicleInfo}>
                <View style={[styles.sheetVehicleIcon, { backgroundColor: colors.muted }]}>
                  <Truck size={20} color={colors['muted-foreground']} />
                </View>
                <View>
                  <View style={styles.sheetVehicleNameRow}>
                    <Text style={[styles.sheetVehicleName, { color: colors.foreground }]}>{active.name}</Text>
                    <StatusBadge status={active.status} />
                  </View>
                  <Text style={[styles.sheetVehicleDetails, { color: colors['muted-foreground'] }]}>
                    {activeDriver?.name} · {active.plate}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setSelected(null)}
                style={styles.closeButton}
                accessibilityLabel="Close"
              >
                <X size={16} color={colors['muted-foreground']} />
              </TouchableOpacity>
            </View>

            <View style={[styles.sheetMetrics, { backgroundColor: `${colors.muted}60` }]}>
              <View style={styles.metric}>
                <Text style={[styles.metricValue, { color: colors.foreground }]}>{active.speed}</Text>
                <Text style={[styles.metricLabel, { color: colors['muted-foreground'] }]}>mph</Text>
              </View>
              <View style={[styles.metricDivider, { borderColor: colors.border }]} />
              <View style={styles.metric}>
                <Text style={[styles.metricValue, { color: colors.foreground }]}>{active.etaMinutes}m</Text>
                <Text style={[styles.metricLabel, { color: colors['muted-foreground'] }]}>ETA</Text>
              </View>
              <View style={[styles.metricDivider, { borderColor: colors.border }]} />
              <View style={styles.metric}>
                <Text style={[styles.metricValue, { color: colors.foreground }]}>{active.fuel}%</Text>
                <Text style={[styles.metricLabel, { color: colors['muted-foreground'] }]}>fuel</Text>
              </View>
            </View>

            <Text style={[styles.sheetRoute, { color: colors['muted-foreground'] }]}>
              <Text style={{ color: colors.foreground }}>{active.location}</Text> → {active.destination}
            </Text>

            <TouchableOpacity
              onPress={() => nav.openVehicle(active.id)}
              style={[styles.sheetButton, { backgroundColor: colors.primary }]}
            >
              <Text style={[styles.sheetButtonText, { color: colors['primary-foreground'] }]}>
                View vehicle details
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  mapImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  mapOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  topControls: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    zIndex: 20,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
  },
  filterButtons: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  filterButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterButtonText: {
    fontSize: 11,
    fontWeight: '500',
  },
  mapActions: {
    position: 'absolute',
    right: 16,
    top: 128,
    zIndex: 20,
    gap: 8,
  },
  mapActionButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pin: {
    position: 'absolute',
    zIndex: 10,
    transform: [{ translateX: -14 }, { translateY: -14 }],
  },
  pinDot: {
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  pinLabel: {
    position: 'absolute',
    left: '50%',
    top: '100%',
    marginTop: 4,
    transform: [{ translateX: -50 }],
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  pinLabelText: {
    fontSize: 10,
    fontWeight: '600',
  },
  vehicleSheet: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    zIndex: 20,
  },
  sheetContent: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  sheetVehicleInfo: {
    flexDirection: 'row',
    gap: 12,
    flex: 1,
  },
  sheetVehicleIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetVehicleNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sheetVehicleName: {
    fontSize: 13,
    fontWeight: '600',
  },
  sheetVehicleDetails: {
    fontSize: 11,
    marginTop: 2,
  },
  closeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetMetrics: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
  },
  metric: {
    flex: 1,
    alignItems: 'center',
  },
  metricValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  metricLabel: {
    fontSize: 10,
    marginTop: 2,
  },
  metricDivider: {
    width: 1,
    borderRightWidth: 1,
  },
  sheetRoute: {
    fontSize: 11,
    marginTop: 12,
  },
  sheetButton: {
    marginTop: 12,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  sheetButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
