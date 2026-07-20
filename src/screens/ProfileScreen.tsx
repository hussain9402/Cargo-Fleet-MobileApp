import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Bell, ChevronRight, Globe, LogOut, MapPin, Moon, Shield, User } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useFleetData } from '../context/FleetDataContext';
import { ROLE_LABELS, can } from '../config/permissions';
import { Avatar, Pill, SectionHeader, SettingGroup, SettingRow, Switch } from '../components/primitives';

interface ProfileScreenProps {
  onLogout: () => void | Promise<void>;
}

export function ProfileScreen({ onLogout }: ProfileScreenProps) {
  const { colors, theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const { vehicles, drivers } = useFleetData();
  const [pushAlerts, setPushAlerts] = useState(true);
  const [criticalOnly, setCriticalOnly] = useState(false);
  const [liveLocation, setLiveLocation] = useState(true);

  const displayName = user?.name ?? 'Guest';
  const initials = displayName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const roleLabel = user?.role ? ROLE_LABELS[user.role] : 'Fleet User';
  const canManageFleet = can(user?.roles, 'vehicles:view') || can(user?.roles, 'drivers:view');

  const allRolesLabel =
    user?.roles && user.roles.length > 0
      ? user.roles.map((r) => ROLE_LABELS[r]).join(', ')
      : roleLabel;

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} showsVerticalScrollIndicator={false}>
      <View style={styles.content}>
        {/* Profile header */}
        <View style={styles.profileHeader}>
          <Avatar initials={initials} size={64} />
          <Text style={[styles.profileName, { color: colors.foreground }]}>{displayName}</Text>
          <Text style={[styles.profileRole, { color: colors['muted-foreground'] }]}>{roleLabel}</Text>
          {user?.company ? <Pill tone="info">{user.company.name}</Pill> : null}
        </View>

        {/* Account section */}
        <SectionHeader title="Account" />
        <SettingGroup>
          <SettingRow
            icon={<User size={18} color={colors['muted-foreground']} />}
            title="Email"
            description={user?.email ?? '—'}
          />
          <SettingRow
            icon={<MapPin size={18} color={colors['muted-foreground']} />}
            title="Organization"
            description={user?.company?.name ?? '—'}
          />
          <SettingRow
            icon={<Globe size={18} color={colors['muted-foreground']} />}
            title="Roles"
            description={allRolesLabel}
          />
        </SettingGroup>

        {/* Notifications section */}
        <SectionHeader title="Notifications" />
        <SettingGroup>
          <SettingRow
            icon={<Bell size={18} color={colors['muted-foreground']} />}
            title="Push alerts"
            trailing={<Switch checked={pushAlerts} onChange={setPushAlerts} label="Push alerts" />}
          />
          <SettingRow
            icon={<Bell size={18} color={colors['muted-foreground']} />}
            title="Critical only"
            description="Only receive high-priority alerts"
            trailing={<Switch checked={criticalOnly} onChange={setCriticalOnly} label="Critical only" />}
          />
          <SettingRow
            icon={<MapPin size={18} color={colors['muted-foreground']} />}
            title="Live location sharing"
            description="Share real-time vehicle positions"
            trailing={<Switch checked={liveLocation} onChange={setLiveLocation} label="Live location" />}
          />
        </SettingGroup>

        {/* Preferences section */}
        <SectionHeader title="Preferences" />
        <SettingGroup>
          <SettingRow
            icon={<Moon size={18} color={colors['muted-foreground']} />}
            title="Dark mode"
            trailing={<Switch checked={theme === 'dark'} onChange={toggleTheme} label="Dark mode" />}
          />
        </SettingGroup>

        {/* Workspace section — only for roles that manage company fleet */}
        {(canManageFleet) && (
          <>
            <SectionHeader title="Workspace" />
            <SettingGroup>
              <SettingRow
                icon={<MapPin size={18} color={colors['muted-foreground']} />}
                title="Vehicles in scope"
                description={`${vehicles.length} vehicles`}
              />
              <SettingRow
                icon={<User size={18} color={colors['muted-foreground']} />}
                title="Drivers in scope"
                description={`${drivers.length} drivers`}
              />
            </SettingGroup>
          </>
        )}

        {user?.roles?.includes('driver') && (
          <>
            <SectionHeader title="My assignment" />
            <SettingGroup>
              <SettingRow
                icon={<MapPin size={18} color={colors['muted-foreground']} />}
                title="Assigned vehicle"
                description={vehicles[0] ? `${vehicles[0].name} · ${vehicles[0].plate}` : 'None linked yet'}
              />
            </SettingGroup>
          </>
        )}

        {user?.roles?.includes('customer') && (
          <>
            <SectionHeader title="My shipments" />
            <SettingGroup>
              <SettingRow
                icon={<MapPin size={18} color={colors['muted-foreground']} />}
                title="Active tracking"
                description="Only your shipments appear in this account"
              />
            </SettingGroup>
          </>
        )}

        {/* Support section */}
        <SectionHeader title="Support" />
        <SettingGroup>
          <SettingRow
            icon={<Shield size={18} color={colors['muted-foreground']} />}
            title="Privacy policy"
            trailing={<ChevronRight size={16} color={colors['muted-foreground']} />}
          />
          <SettingRow
            icon={<Shield size={18} color={colors['muted-foreground']} />}
            title="Terms of service"
            trailing={<ChevronRight size={16} color={colors['muted-foreground']} />}
          />
        </SettingGroup>

        {/* Logout */}
        <TouchableOpacity onPress={onLogout} style={styles.logoutButton}>
          <View style={[styles.logoutContent, { backgroundColor: `${colors.destructive}15` }]}>
            <LogOut size={18} color={colors.destructive} />
            <Text style={[styles.logoutText, { color: colors.destructive }]}>Sign out</Text>
          </View>
        </TouchableOpacity>

        <Text style={[styles.versionText, { color: colors['muted-foreground'] }]}>Cargo Fleet v1.0.0</Text>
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
  profileHeader: {
    alignItems: 'center',
    gap: 8,
    paddingBottom: 20,
  },
  profileName: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 12,
  },
  profileRole: {
    fontSize: 12,
  },
  logoutButton: {
    marginTop: 8,
  },
  logoutContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: '600',
  },
  versionText: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 8,
  },
});
