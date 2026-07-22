import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { ChevronLeft, ChevronRight, Clock, MessageSquare, Phone, ShieldCheck, Truck } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { useFleetData } from '../context/FleetDataContext';
import { Avatar, Card, HealthRing, Pill, ProgressBar } from '../components/primitives';
import { ScreenSkeleton } from '../components/Skeleton';
import type { Nav } from '../types/navigation';

interface DriverDetailScreenProps {
  id: string;
  nav: Nav;
  onBack: () => void;
}

export function DriverDetailScreen({ id, nav, onBack }: DriverDetailScreenProps) {
  const { colors } = useTheme();
  const { getDriver, getVehicle, loading } = useFleetData();
  const driver = getDriver(id);
  if (!driver) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={onBack} style={styles.headerButton} accessibilityLabel="Back">
            <ChevronLeft size={20} color={colors.foreground} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Driver</Text>
          <View style={styles.headerSpacer} />
        </View>
        {loading ? (
          <View style={{ padding: 16 }}>
            <ScreenSkeleton variant="detail" />
          </View>
        ) : (
          <Text style={{ color: colors['muted-foreground'], padding: 16, fontSize: 13 }}>
            This driver is not in your account scope.
          </Text>
        )}
      </View>
    );
  }
  const vehicle = getVehicle(driver.vehicleId);

  const statusLabel =
    driver.status === 'on-trip' ? 'On trip' : driver.status === 'resting' ? 'Resting' : 'Off duty';
  const statusTone = driver.status === 'on-trip' ? 'success' : driver.status === 'resting' ? 'warning' : 'neutral';

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={onBack} style={styles.headerButton} accessibilityLabel="Back">
          <ChevronLeft size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Driver</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Identity */}
          <View style={styles.identity}>
            <Avatar initials={driver.initials} size={64} />
            <Text style={[styles.identityName, { color: colors.foreground }]}>{driver.name}</Text>
            <View style={styles.identityStatus}>
              <Pill tone={statusTone as 'success' | 'warning' | 'neutral'}>{statusLabel}</Pill>
              <Text style={[styles.identityJoined, { color: colors['muted-foreground'] }]}>Since {driver.joined}</Text>
            </View>
            <View style={styles.identityActions}>
              <TouchableOpacity
                onPress={() => Linking.openURL(`tel:${driver.phone}`)}
                style={[styles.actionButton, { backgroundColor: colors.primary }]}
              >
                <Phone size={16} color={colors['primary-foreground']} />
                <Text style={[styles.actionButtonText, { color: colors['primary-foreground'] }]}>Call</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: 'transparent', borderColor: colors.border }]}
              >
                <MessageSquare size={16} color={colors.foreground} />
                <Text style={[styles.actionButtonTextSecondary, { color: colors.foreground }]}>Message</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Safety score */}
          <Card>
            <View style={styles.healthContent}>
              <HealthRing value={driver.safetyScore} size={56} />
              <View style={styles.healthText}>
                <View style={styles.healthTitleRow}>
                  <ShieldCheck size={16} color={colors.success} />
                  <Text style={[styles.healthTitle, { color: colors.foreground }]}>Safety score</Text>
                </View>
                <Text style={[styles.healthDescription, { color: colors['muted-foreground'] }]}>
                  {driver.safetyScore >= 90
                    ? 'Excellent — top 10% of fleet.'
                    : driver.safetyScore >= 80
                      ? 'Good standing this quarter.'
                      : 'Coaching recommended on braking.'}
                </Text>
              </View>
            </View>
          </Card>

          {/* Hours of service */}
          <Card>
            <View style={styles.hoursHeader}>
              <View style={styles.hoursLabel}>
                <Clock size={16} color={colors['muted-foreground']} />
                <Text style={[styles.hoursTitle, { color: colors.foreground }]}>Hours of service</Text>
              </View>
              <Text style={[styles.hoursRemaining, { color: colors['muted-foreground'] }]}>{driver.hoursRemaining}h remaining</Text>
            </View>
            <View style={styles.hoursProgress}>
              <ProgressBar value={(driver.hoursThisWeek / 60) * 100} />
              <View style={styles.hoursLabels}>
                <Text style={[styles.hoursLabelText, { color: colors['muted-foreground'] }]}>{driver.hoursThisWeek}h logged</Text>
                <Text style={[styles.hoursLabelText, { color: colors['muted-foreground'] }]}>60h weekly limit</Text>
              </View>
            </View>
          </Card>

          {/* Performance */}
          <View style={styles.performanceGrid}>
            <View style={[styles.performanceCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.performanceLabel, { color: colors['muted-foreground'] }]}>Total trips</Text>
              <Text style={[styles.performanceValue, { color: colors.foreground }]}>{driver.trips}</Text>
            </View>
            <View style={[styles.performanceCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.performanceLabel, { color: colors['muted-foreground'] }]}>On-time rate</Text>
              <Text style={[styles.performanceValue, { color: colors.foreground }]}>{driver.onTimeRate}%</Text>
            </View>
          </View>

          {/* Assigned vehicle */}
          {vehicle && (
            <View>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Assigned vehicle</Text>
              <Card onPress={() => nav.openVehicle(vehicle.id)} style={styles.vehicleCard}>
                <View style={styles.vehicleContent}>
                  <View style={[styles.vehicleIcon, { backgroundColor: colors.muted }]}>
                    <Truck size={20} color={colors['muted-foreground']} />
                  </View>
                  <View style={styles.vehicleInfo}>
                    <Text style={[styles.vehicleName, { color: colors.foreground }]}>{vehicle.name}</Text>
                    <Text style={[styles.vehicleDetails, { color: colors['muted-foreground'] }]} numberOfLines={1}>
                      {vehicle.model} · {vehicle.plate}
                    </Text>
                  </View>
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
  headerSpacer: {
    width: 32,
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
    alignItems: 'center',
    gap: 12,
  },
  identityName: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 12,
  },
  identityStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  identityJoined: {
    fontSize: 11,
  },
  identityActions: {
    flexDirection: 'row',
    width: '100%',
    gap: 8,
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  actionButtonTextSecondary: {
    fontSize: 13,
    fontWeight: '500',
  },
  healthContent: {
    flexDirection: 'row',
    gap: 16,
  },
  healthText: {
    flex: 1,
  },
  healthTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  healthTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  healthDescription: {
    fontSize: 11,
    marginTop: 2,
  },
  hoursHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  hoursLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hoursTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  hoursRemaining: {
    fontSize: 11,
  },
  hoursProgress: {
    marginTop: 12,
  },
  hoursLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  hoursLabelText: {
    fontSize: 10,
  },
  performanceGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  performanceCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  performanceLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  performanceValue: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 10,
  },
  vehicleCard: {
    padding: 14,
  },
  vehicleContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  vehicleIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehicleInfo: {
    flex: 1,
  },
  vehicleName: {
    fontSize: 13,
    fontWeight: '600',
  },
  vehicleDetails: {
    fontSize: 11,
  },
});
