import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { ChevronRight, Route, Sparkles, Truck } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useFleetData } from '../context/FleetDataContext';
import { useAddAction, useScreenAddAction } from '../context/AddActionContext';
import { ActionSheet, type ActionSheetItem } from '../components/ActionSheet';
import { ScreenSkeleton } from '../components/Skeleton';
import { Card, SectionHeader, StatCard } from '../components/primitives';
import { navForUser } from '../config/navigation';
import { ROLE_LABELS, can } from '../config/permissions';
import type { Nav } from '../types/navigation';

interface DashboardScreenProps {
  nav: Nav;
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardScreen({ nav }: DashboardScreenProps) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { summary, loading, offline } = useFleetData();
  const { queueCreate } = useAddAction();
  const [opsOpen, setOpsOpen] = useState(false);

  const canAddTrip = can(user, 'trips:manage');
  const canAddVehicle = can(user, 'vehicles:manage');
  const canAddSomething = canAddTrip || canAddVehicle;

  const openOps = () => setOpsOpen(true);
  useScreenAddAction(canAddSomething, openOps, 'Add');

  const opsItems = useMemo((): ActionSheetItem[] => {
    const items: ActionSheetItem[] = [];
    if (canAddTrip) {
      items.push({
        key: 'trip',
        label: 'Add trip',
        icon: Route,
        onPress: () => {
          queueCreate('trip');
          nav.goTab('trips');
        },
      });
    }
    if (canAddVehicle) {
      items.push({
        key: 'vehicle',
        label: 'Add vehicle',
        icon: Truck,
        onPress: () => {
          queueCreate('vehicle');
          nav.goTab('vehicles');
        },
      });
    }
    return items;
  }, [canAddTrip, canAddVehicle, nav, queueCreate]);

  const roleLabel = user?.role ? ROLE_LABELS[user.role] : 'Fleet User';
  const firstName = (user?.name ?? 'there').split(' ')[0];
  const quickAccess = navForUser(user).filter(
    (e) => e.tab !== 'home' && e.tab !== 'profile',
  );
  const isOwnScope =
    user?.roles?.includes('driver') || user?.roles?.includes('customer');

  const stats = summary
    ? isOwnScope
      ? [
          { label: 'My vehicles', value: `${summary.vehicles.total}`, sub: `${summary.vehicles.moving} moving` },
          { label: 'My trips', value: `${summary.trips.total}`, sub: `${summary.trips.inTransit} active` },
          { label: 'In transit', value: `${summary.trips.inTransit}`, sub: `${summary.trips.delayed} delayed` },
          { label: 'Health', value: `${summary.fleetHealth}`, sub: '%' },
        ]
      : [
          { label: 'Vehicles', value: `${summary.vehicles.total}`, sub: `${summary.vehicles.moving} moving` },
          { label: 'Drivers', value: `${summary.drivers.total}`, sub: `${summary.drivers.onTrip} on trip` },
          { label: 'Active trips', value: `${summary.trips.inTransit}`, sub: `${summary.trips.delayed} delayed` },
          { label: 'Fleet health', value: `${summary.fleetHealth}`, sub: '%' },
        ]
    : [];

  return (
    <>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.greeting, { color: colors['muted-foreground'] }]}>
                {greeting()}, {firstName}
              </Text>
              <Text style={[styles.title, { color: colors.foreground }]}>{roleLabel}</Text>
              {user?.company ? (
                <Text style={[styles.company, { color: colors['muted-foreground'] }]}>
                  {user.company.name}
                </Text>
              ) : null}
            </View>
          </View>

          {offline && !(loading && !summary) ? (
            <Card style={{ borderColor: colors.warning }}>
              <Text style={{ color: colors.warning, fontSize: 12 }}>
                Working offline — showing the last known data. Pull to refresh when reconnected.
              </Text>
            </Card>
          ) : null}

          {loading && !summary ? (
            <ScreenSkeleton variant="dashboard" />
          ) : summary ? (
            <View style={styles.statGrid}>
              {stats.map((s) => (
                <StatCard key={s.label} label={s.label} value={s.value} unit={s.sub} style={styles.statCard} />
              ))}
            </View>
          ) : (
            <Card>
              <Text style={{ color: colors['muted-foreground'], fontSize: 12 }}>
                No fleet data available for your account yet.
              </Text>
            </Card>
          )}

          {!(loading && !summary) && can(user, 'ai:view') ? (
            <Card
              onPress={() => nav.goTab('ai')}
              style={[styles.aiCard, { backgroundColor: colors.accent, borderColor: colors.primary }]}
            >
              <View style={styles.aiContent}>
                <View style={[styles.aiIcon, { backgroundColor: `${colors.primary}25` }]}>
                  <Sparkles size={16} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.aiHeader}>
                    <Text style={[styles.aiTitle, { color: colors.foreground }]}>AI recommendation</Text>
                    <ChevronRight size={16} color={colors['muted-foreground']} />
                  </View>
                  <Text style={[styles.aiDescription, { color: colors['muted-foreground'] }]}>
                    {summary && summary.vehicles.maintenance > 0
                      ? `${summary.vehicles.maintenance} vehicle(s) in your scope need maintenance.`
                      : 'Your scoped fleet looks healthy. Tap for insights.'}
                  </Text>
                </View>
              </View>
            </Card>
          ) : null}

          {!(loading && !summary) && quickAccess.length > 0 && (
            <View>
              <SectionHeader title="Quick access" />
              <View style={styles.quickGrid}>
                {quickAccess.map((entry) => {
                  const Icon = entry.icon;
                  return (
                    <TouchableOpacity
                      key={entry.tab}
                      onPress={() => nav.goTab(entry.tab)}
                      style={[styles.quickItem, { backgroundColor: colors.card, borderColor: colors.border }]}
                    >
                      <View style={[styles.quickIcon, { backgroundColor: colors.muted }]}>
                        <Icon size={18} color={colors.primary} />
                      </View>
                      <Text style={[styles.quickLabel, { color: colors.foreground }]}>{entry.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      <ActionSheet
        visible={opsOpen}
        title="What would you like to add?"
        subtitle="Choose an operation"
        items={opsItems}
        onClose={() => setOpsOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 24, gap: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { fontSize: 11, fontWeight: '500' },
  title: { fontSize: 18, fontWeight: '600', marginTop: 2 },
  company: { fontSize: 11, marginTop: 2 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  statCard: { width: '47%', flexGrow: 1 },
  aiCard: { borderWidth: 1 },
  aiContent: { flexDirection: 'row', gap: 12 },
  aiIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  aiHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  aiTitle: { fontSize: 13, fontWeight: '600' },
  aiDescription: { fontSize: 12, lineHeight: 18, marginTop: 2 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  quickItem: {
    width: '47%',
    flexGrow: 1,
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  quickIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { fontSize: 13, fontWeight: '600' },
});
