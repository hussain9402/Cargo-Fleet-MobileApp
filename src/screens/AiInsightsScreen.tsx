import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { AlertTriangle, Fuel, Route, ShieldAlert, Sparkles, Wrench } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { alerts, getVehicle } from '../data/mockData';
import type { Alert, AlertSeverity } from '../data/types';
import { Card, Pill } from '../components/primitives';
import type { Nav } from '../types/navigation';

const categoryIcon: Record<Alert['category'], any> = {
  maintenance: Wrench,
  route: Route,
  safety: ShieldAlert,
  fuel: Fuel,
};

const severityLabel: Record<AlertSeverity, string> = {
  critical: 'Critical',
  warning: 'Warning',
  info: 'Insight',
};

function severityTone(s: AlertSeverity): 'danger' | 'warning' | 'info' {
  if (s === 'critical') return 'danger';
  if (s === 'warning') return 'warning';
  return 'info';
}

interface AiInsightsScreenProps {
  nav: Nav;
}

export function AiInsightsScreen({ nav }: AiInsightsScreenProps) {
  const { colors } = useTheme();
  const critical = alerts.filter((a) => a.severity === 'critical').length;
  const warnings = alerts.filter((a) => a.severity === 'warning').length;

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
            Cargo analyzed 5 vehicles and 142 signals in the last hour. Here is what needs your attention.
          </Text>
        </View>

        {/* Summary */}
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

        {/* Alerts feed */}
        <View style={styles.alertsList}>
          {alerts.map((a) => {
            const Icon = categoryIcon[a.category];
            const vehicle = a.vehicleId ? getVehicle(a.vehicleId) : undefined;
            const tone = severityTone(a.severity);

            return (
              <Card key={a.id} style={styles.alertCard}>
                <View style={styles.alertContent}>
                  <View
                    style={[
                      styles.alertIcon,
                      tone === 'danger'
                        ? { backgroundColor: `${colors.destructive}15`, color: colors.destructive }
                        : tone === 'warning'
                          ? { backgroundColor: `${colors.warning}15`, color: colors.warning }
                          : { backgroundColor: colors.accent, color: colors['accent-foreground'] },
                    ]}
                  >
                    <Icon size={16} color={tone === 'danger' ? colors.destructive : tone === 'warning' ? colors.warning : colors['accent-foreground']} />
                  </View>
                  <View style={styles.alertText}>
                    <View style={styles.alertHeader}>
                      <Pill tone={tone}>{severityLabel[a.severity]}</Pill>
                      <Text style={[styles.alertTime, { color: colors['muted-foreground'] }]}>{a.time}</Text>
                    </View>
                    <Text style={[styles.alertTitle, { color: colors.foreground }]}>{a.title}</Text>
                    <Text style={[styles.alertDescription, { color: colors['muted-foreground'] }]}>{a.detail}</Text>

                    <View style={styles.alertActions}>
                      {a.severity !== 'info' && vehicle && (
                        <TouchableOpacity
                          onPress={() => nav.openVehicle(vehicle.id)}
                          style={[styles.actionButton, { backgroundColor: colors.primary }]}
                        >
                          <Text style={[styles.actionButtonText, { color: colors['primary-foreground'] }]}>
                            {a.category === 'route' ? 'Apply reroute' : 'Resolve'}
                          </Text>
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity
                        style={[styles.actionButton, { backgroundColor: 'transparent', borderColor: colors.border }]}
                      >
                        <Text style={[styles.actionButtonTextSecondary, { color: colors['muted-foreground'] }]}>
                          Dismiss
                        </Text>
                      </TouchableOpacity>
                    </View>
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
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 24,
    gap: 20,
  },
  header: {
    gap: 6,
  },
  headerIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 18,
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  summaryCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 6,
  },
  alertsList: {
    gap: 12,
  },
  alertCard: {
    padding: 16,
  },
  alertContent: {
    flexDirection: 'row',
    gap: 12,
  },
  alertIcon: {
    width: 32,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  alertText: {
    flex: 1,
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  alertTime: {
    fontSize: 10,
  },
  alertTitle: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 6,
    lineHeight: 18,
  },
  alertDescription: {
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  alertActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  actionButtonText: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionButtonTextSecondary: {
    fontSize: 11,
    fontWeight: '500',
  },
});
