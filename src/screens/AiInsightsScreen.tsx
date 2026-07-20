import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { AlertTriangle, Fuel, Route, ShieldAlert, Sparkles, Wrench } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { useFleetData } from '../context/FleetDataContext';
import { useAuth } from '../context/AuthContext';
import { Card, Pill } from '../components/primitives';
import type { Nav } from '../types/navigation';

type Insight = {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  category: 'maintenance' | 'route' | 'safety' | 'fuel';
  title: string;
  detail: string;
  vehicleId?: string;
  time: string;
};

const categoryIcon = {
  maintenance: Wrench,
  route: Route,
  safety: ShieldAlert,
  fuel: Fuel,
} as const;

function severityTone(s: Insight['severity']): 'danger' | 'warning' | 'info' {
  if (s === 'critical') return 'danger';
  if (s === 'warning') return 'warning';
  return 'info';
}

interface AiInsightsScreenProps {
  nav: Nav;
}

/** Build insights from the caller's scoped fleet data — no mock/dummy feed. */
function buildInsights(
  vehicles: ReturnType<typeof useFleetData>['vehicles'],
  trips: ReturnType<typeof useFleetData>['trips'],
): Insight[] {
  const now = 'Just now';
  const items: Insight[] = [];

  for (const v of vehicles) {
    if (v.health < 50 || v.status === 'maintenance') {
      items.push({
        id: `maint-${v.id}`,
        severity: 'critical',
        category: 'maintenance',
        title: `${v.name} needs service`,
        detail: `Health at ${v.health}%. ${v.nextService || 'Schedule maintenance soon.'}`,
        vehicleId: v.id,
        time: now,
      });
    } else if (v.health < 70) {
      items.push({
        id: `maint-warn-${v.id}`,
        severity: 'warning',
        category: 'maintenance',
        title: `${v.name} health declining`,
        detail: `Health at ${v.health}%. Plan service before the next long haul.`,
        vehicleId: v.id,
        time: now,
      });
    }
    if (v.fuel < 25) {
      items.push({
        id: `fuel-${v.id}`,
        severity: v.fuel < 15 ? 'critical' : 'warning',
        category: 'fuel',
        title: `Low fuel on ${v.name}`,
        detail: `Tank at ${v.fuel}%. Nearest depot recommended before continuing.`,
        vehicleId: v.id,
        time: now,
      });
    }
  }

  for (const t of trips) {
    if (t.status === 'delayed') {
      items.push({
        id: `route-${t.id}`,
        severity: 'warning',
        category: 'route',
        title: `${t.ref} is delayed`,
        detail: `${t.origin} → ${t.destination}. Consider alternate routing.`,
        vehicleId: t.vehicleId ?? undefined,
        time: now,
      });
    }
  }

  if (items.length === 0) {
    items.push({
      id: 'ok',
      severity: 'info',
      category: 'safety',
      title: 'No urgent issues in your scope',
      detail: 'Based on your assigned vehicles and trips, operations look stable.',
      time: now,
    });
  }

  return items;
}

export function AiInsightsScreen({ nav }: AiInsightsScreenProps) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { vehicles, trips, getVehicle } = useFleetData();
  const insights = useMemo(() => buildInsights(vehicles, trips), [vehicles, trips]);
  const critical = insights.filter((a) => a.severity === 'critical').length;
  const warnings = insights.filter((a) => a.severity === 'warning').length;

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} showsVerticalScrollIndicator={false}>
      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <View style={[styles.iconContainer, { backgroundColor: `${colors.primary}25` }]}>
              <Sparkles size={16} color={colors.primary} />
            </View>
            <Text style={[styles.title, { color: colors.foreground }]}>AI Insights</Text>
          </View>
          <Text style={[styles.subtitle, { color: colors['muted-foreground'] }]}>
            Analyzed {vehicles.length} vehicle(s) and {trips.length} trip(s) for{' '}
            {user?.company?.name ?? 'your account'} — only data you can access.
          </Text>
        </View>

        <View style={styles.summaryGrid}>
          <View style={[styles.summaryCard, { backgroundColor: `${colors.destructive}15`, borderColor: colors.destructive }]}>
            <View style={styles.summaryHeader}>
              <AlertTriangle size={16} color={colors.destructive} />
              <Text style={[styles.summaryLabel, { color: colors.destructive }]}>Needs action</Text>
            </View>
            <Text style={[styles.summaryValue, { color: colors.foreground }]}>{critical}</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: `${colors.warning}15`, borderColor: colors.warning }]}>
            <View style={styles.summaryHeader}>
              <Route size={16} color={colors.warning} />
              <Text style={[styles.summaryLabel, { color: colors.warning }]}>Recommendations</Text>
            </View>
            <Text style={[styles.summaryValue, { color: colors.foreground }]}>{warnings}</Text>
          </View>
        </View>

        <View style={styles.alertsList}>
          {insights.map((a) => {
            const Icon = categoryIcon[a.category];
            const vehicle = a.vehicleId ? getVehicle(a.vehicleId) : undefined;
            const tone = severityTone(a.severity);

            return (
              <Card key={a.id} style={styles.alertCard}>
                <View style={styles.alertContent}>
                  <View style={[styles.alertIcon, { backgroundColor: `${colors.primary}18` }]}>
                    <Icon
                      size={16}
                      color={
                        tone === 'danger'
                          ? colors.destructive
                          : tone === 'warning'
                            ? colors.warning
                            : colors.primary
                      }
                    />
                  </View>
                  <View style={styles.alertText}>
                    <View style={styles.alertHeader}>
                      <Pill tone={tone}>
                        {a.severity === 'critical' ? 'Critical' : a.severity === 'warning' ? 'Warning' : 'Insight'}
                      </Pill>
                      <Text style={[styles.alertTime, { color: colors['muted-foreground'] }]}>{a.time}</Text>
                    </View>
                    <Text style={[styles.alertTitle, { color: colors.foreground }]}>{a.title}</Text>
                    <Text style={[styles.alertDescription, { color: colors['muted-foreground'] }]}>{a.detail}</Text>

                    {a.severity !== 'info' && vehicle ? (
                      <View style={styles.alertActions}>
                        <TouchableOpacity
                          onPress={() => nav.openVehicle(vehicle.id)}
                          style={[styles.actionButton, { backgroundColor: colors.primary }]}
                        >
                          <Text style={[styles.actionButtonText, { color: colors['primary-foreground'] }]}>
                            View vehicle
                          </Text>
                        </TouchableOpacity>
                      </View>
                    ) : null}
                  </View>
                </View>
              </Card>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 24, gap: 20 },
  header: { gap: 6 },
  headerIcon: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 18, fontWeight: '600' },
  subtitle: { fontSize: 12, lineHeight: 18 },
  summaryGrid: { flexDirection: 'row', gap: 12 },
  summaryCard: { flex: 1, borderRadius: 16, borderWidth: 1, padding: 14 },
  summaryHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  summaryLabel: { fontSize: 11, fontWeight: '500' },
  summaryValue: { fontSize: 18, fontWeight: '600', marginTop: 6 },
  alertsList: { gap: 12 },
  alertCard: { padding: 16 },
  alertContent: { flexDirection: 'row', gap: 12 },
  alertIcon: {
    width: 32,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  alertText: { flex: 1 },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  alertTime: { fontSize: 10 },
  alertTitle: { fontSize: 13, fontWeight: '600', marginTop: 6, lineHeight: 18 },
  alertDescription: { fontSize: 12, lineHeight: 18, marginTop: 4 },
  alertActions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  actionButton: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  actionButtonText: { fontSize: 11, fontWeight: '600' },
});
