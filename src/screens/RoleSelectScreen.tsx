import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import {
  Building2,
  DollarSign,
  LayoutDashboard,
  LifeBuoy,
  MapPin,
  Package,
  ShieldCheck,
  Truck,
  Users,
  Wrench,
} from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { Screen } from '../components/Screen';
import type { UserRole } from '../types/auth';

const roles: { id: UserRole; title: string; description: string; icon: typeof LayoutDashboard }[] = [
  { id: 'super_admin', title: 'Super Admin', description: 'Manage the whole platform and every company.', icon: ShieldCheck },
  { id: 'company_owner', title: 'Company Owner', description: 'Administer your entire company.', icon: Building2 },
  { id: 'fleet_manager', title: 'Fleet Manager', description: 'Day-to-day fleet operations.', icon: LayoutDashboard },
  { id: 'dispatcher', title: 'Dispatcher', description: 'Trip scheduling and coordination.', icon: MapPin },
  { id: 'driver_manager', title: 'Driver Manager', description: 'Manage drivers and performance.', icon: Users },
  { id: 'maintenance_manager', title: 'Maintenance Manager', description: 'Vehicle health and servicing.', icon: Wrench },
  { id: 'finance_manager', title: 'Finance Manager', description: 'Billing, revenue and costs.', icon: DollarSign },
  { id: 'customer_support', title: 'Customer Support', description: 'Tickets and delivery inquiries.', icon: LifeBuoy },
  { id: 'driver', title: 'Driver', description: 'Execute assigned deliveries.', icon: Truck },
  { id: 'customer', title: 'Customer', description: 'Track your shipments.', icon: Package },
];

export function RoleSelectScreen() {
  const { colors } = useTheme();
  const { setRole, isSubmitting, authError } = useAuth();
  const [selected, setSelected] = useState<UserRole>('fleet_manager');

  const handleContinue = async () => {
    await setRole(selected);
  };

  return (
    <Screen>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.foreground }]}>Select your role</Text>
          <Text style={[styles.subtitle, { color: colors['muted-foreground'] }]}>
            Choose the role that best describes your work.
          </Text>
        </View>

        {authError && (
          <View style={[styles.errorBox, { backgroundColor: `${colors.destructive}15`, borderColor: colors.destructive }]}>
            <Text style={[styles.errorText, { color: colors.destructive }]}>{authError}</Text>
          </View>
        )}

        <View style={styles.roles}>
          {roles.map((role) => {
            const Icon = role.icon;
            const isSelected = selected === role.id;

            return (
              <TouchableOpacity
                key={role.id}
                onPress={() => setSelected(role.id)}
                style={[
                  styles.roleCard,
                  {
                    backgroundColor: isSelected ? colors.card : 'transparent',
                    borderColor: isSelected ? colors.primary : colors.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.roleIcon,
                    {
                      backgroundColor: isSelected ? `${colors.primary}25` : colors.muted,
                    },
                  ]}
                >
                  <Icon
                    size={24}
                    color={isSelected ? colors.primary : colors['muted-foreground']}
                  />
                </View>
                <View style={styles.roleText}>
                  <Text
                    style={[
                      styles.roleTitle,
                      { color: isSelected ? colors.foreground : colors['muted-foreground'] },
                    ]}
                  >
                    {role.title}
                  </Text>
                  <Text style={[styles.roleDescription, { color: colors['muted-foreground'] }]}>
                    {role.description}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          onPress={handleContinue}
          disabled={isSubmitting}
          style={[
            styles.continueButton,
            { backgroundColor: colors.primary, opacity: isSubmitting ? 0.7 : 1 },
          ]}
        >
          {isSubmitting ? (
            <ActivityIndicator color={colors['primary-foreground']} />
          ) : (
            <Text style={[styles.continueText, { color: colors['primary-foreground'] }]}>Continue</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    padding: 24,
    justifyContent: 'center',
    gap: 24,
  },
  header: {
    gap: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: 13,
  },
  errorBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    fontSize: 13,
    textAlign: 'center',
  },
  roles: {
    gap: 12,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  roleIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleText: {
    flex: 1,
    gap: 2,
  },
  roleTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  roleDescription: {
    fontSize: 11,
    marginTop: 2,
  },
  continueButton: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
  },
  continueText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
