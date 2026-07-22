import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import {
  Bell,
  ChevronRight,
  Globe,
  LogOut,
  MapPin,
  Moon,
  Package,
  Pencil,
  Shield,
  Truck,
  User,
  X,
} from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useFleetData } from '../context/FleetDataContext';
import { usePreferences } from '../context/PreferencesContext';
import { ROLE_LABELS, can } from '../config/permissions';
import { Avatar, Pill, SectionHeader, SettingGroup, SettingRow, Switch } from '../components/primitives';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { showInfoSnackbar, showSuccessSnackbar } from '../components/Snackbar';
import { ScreenSkeleton } from '../components/Skeleton';

interface ProfileScreenProps {
  onLogout: () => void | Promise<void>;
}

const PRIVACY_URL = 'https://www.openstreetmap.org/copyright';
const TERMS_URL = 'https://www.openstreetmap.org/copyright';

export function ProfileScreen({ onLogout }: ProfileScreenProps) {
  const { colors, theme, setTheme } = useTheme();
  const { user, updateProfile, isSubmitting } = useAuth();
  const { vehicles, drivers, trips, getVehicle, loading } = useFleetData();
  const {
    liveLocationSharing,
    setLiveLocationSharing,
    pushAlerts,
    setPushAlerts,
    criticalOnly,
    setCriticalOnly,
  } = usePreferences();

  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [name, setName] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const displayName = user?.name ?? 'Guest';
  const initials =
    displayName
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || '?';
  const roleLabel = user?.role ? ROLE_LABELS[user.role] : 'Fleet User';
  const canManageFleet = can(user, 'vehicles:view') || can(user, 'drivers:view');
  const isDriver = !!user?.roles?.includes('driver') || can(user, 'trips:drive');
  const isCustomer = !!user?.roles?.includes('customer') || can(user, 'shipments:track');

  const allRolesLabel =
    user?.roles && user.roles.length > 0
      ? user.roles.map((r) => ROLE_LABELS[r]).join(', ')
      : roleLabel;

  const myDriver = useMemo(
    () => (user ? drivers.find((d) => d.userId === user.id) : undefined),
    [drivers, user],
  );

  const assignedVehicle = useMemo(() => {
    if (myDriver?.vehicleId) return getVehicle(myDriver.vehicleId);
    if (myDriver) {
      const fromTrip = trips.find(
        (t) =>
          t.driverId === myDriver.id &&
          (t.status === 'in-transit' || t.status === 'delayed' || t.status === 'scheduled'),
      );
      if (fromTrip?.vehicleId) return getVehicle(fromTrip.vehicleId);
    }
    return undefined;
  }, [myDriver, trips, getVehicle]);

  const activeShipments = useMemo(
    () => trips.filter((t) => t.status !== 'completed').length,
    [trips],
  );

  const appVersion = Constants.expoConfig?.version ?? Constants.nativeAppVersion ?? '1.0.0';

  const openEdit = () => {
    setName(user?.name ?? '');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setFormError(null);
    setEditOpen(true);
  };

  const closeEdit = () => {
    if (isSubmitting) return;
    setEditOpen(false);
    setFormError(null);
  };

  const submitEdit = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setFormError('Name is required');
      return;
    }
    if (newPassword) {
      if (newPassword.length < 6) {
        setFormError('New password must be at least 6 characters');
        return;
      }
      if (newPassword !== confirmPassword) {
        setFormError('New passwords do not match');
        return;
      }
      if (!currentPassword) {
        setFormError('Enter your current password to change it');
        return;
      }
    }

    const nameChanged = trimmed !== (user?.name ?? '');
    if (!nameChanged && !newPassword) {
      setFormError('No changes to save');
      return;
    }

    setFormError(null);
    try {
      await updateProfile({
        ...(nameChanged ? { name: trimmed } : {}),
        ...(newPassword
          ? { currentPassword, newPassword }
          : {}),
      });
      setEditOpen(false);
    } catch {
      setFormError('Could not update profile. Check your details and try again.');
    }
  };

  const openLink = async (url: string, label: string) => {
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch {
      showInfoSnackbar(`Unable to open ${label}`);
    }
  };

  const onTogglePush = (value: boolean) => {
    setPushAlerts(value);
    showSuccessSnackbar(
      value ? 'Push alerts enabled (delivery coming soon)' : 'Push alerts disabled',
    );
  };

  const onToggleCritical = (value: boolean) => {
    setCriticalOnly(value);
    showSuccessSnackbar(value ? 'Critical-only mode on' : 'All alert types allowed');
  };

  const onToggleLive = (value: boolean) => {
    setLiveLocationSharing(value);
    showSuccessSnackbar(
      value
        ? 'Live location sharing on while your trip is running'
        : 'Live location sharing off',
    );
  };

  const performSignOut = async () => {
    setSigningOut(true);
    try {
      await onLogout();
    } finally {
      setSigningOut(false);
      setConfirmSignOut(false);
    }
  };

  const field = (
    label: string,
    value: string,
    onChangeText: (v: string) => void,
    opts?: { secure?: boolean; placeholder?: string; autoCapitalize?: 'none' | 'words' },
  ) => (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: colors['muted-foreground'] }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={opts?.placeholder}
        placeholderTextColor={colors['muted-foreground']}
        secureTextEntry={opts?.secure}
        autoCapitalize={opts?.autoCapitalize ?? 'none'}
        style={[
          styles.input,
          {
            color: colors.foreground,
            borderColor: colors.border,
            backgroundColor: colors.background,
          },
        ]}
      />
    </View>
  );

  return (
    <>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {loading ? (
            <ScreenSkeleton variant="profile" />
          ) : (
            <>
          <View style={styles.profileHeader}>
            <Avatar initials={initials} size={64} />
            <Text style={[styles.profileName, { color: colors.foreground }]}>{displayName}</Text>
            <Text style={[styles.profileRole, { color: colors['muted-foreground'] }]}>
              {roleLabel}
            </Text>
            {user?.company ? <Pill tone="info">{user.company.name}</Pill> : null}
            <TouchableOpacity
              onPress={openEdit}
              style={[styles.editBtn, { backgroundColor: colors.primary }]}
              accessibilityLabel="Edit profile"
            >
              <Pencil size={14} color={colors['primary-foreground']} />
              <Text style={[styles.editBtnText, { color: colors['primary-foreground'] }]}>
                Edit profile
              </Text>
            </TouchableOpacity>
          </View>

          <SectionHeader title="Account" />
          <SettingGroup>
            <SettingRow
              icon={<Pencil size={18} color={colors['muted-foreground']} />}
              title="Edit profile"
              description="Update name or password"
              onPress={openEdit}
              trailing={<ChevronRight size={16} color={colors['muted-foreground']} />}
            />
            <SettingRow
              icon={<User size={18} color={colors['muted-foreground']} />}
              title="Email"
              description={user?.email ?? '—'}
            />
            <SettingRow
              icon={<MapPin size={18} color={colors['muted-foreground']} />}
              title="Organization"
              description={user?.company?.name ?? 'Platform'}
            />
            <SettingRow
              icon={<Globe size={18} color={colors['muted-foreground']} />}
              title="Roles"
              description={allRolesLabel}
            />
          </SettingGroup>

          <SectionHeader title="Notifications" />
          <SettingGroup>
            <SettingRow
              icon={<Bell size={18} color={colors['muted-foreground']} />}
              title="Push alerts"
              description="Preference saved on this device"
              trailing={<Switch checked={pushAlerts} onChange={onTogglePush} label="Push alerts" />}
            />
            <SettingRow
              icon={<Bell size={18} color={colors['muted-foreground']} />}
              title="Critical only"
              description="High-priority alerts preference"
              trailing={
                <Switch
                  checked={criticalOnly}
                  onChange={onToggleCritical}
                  label="Critical only"
                />
              }
            />
            {isDriver ? (
              <SettingRow
                icon={<MapPin size={18} color={colors['muted-foreground']} />}
                title="Live location sharing"
                description={
                  liveLocationSharing
                    ? 'Shares GPS only while your trip is running'
                    : 'Off — managers will not see live GPS'
                }
                trailing={
                  <Switch
                    checked={liveLocationSharing}
                    onChange={onToggleLive}
                    label="Live location"
                  />
                }
              />
            ) : null}
          </SettingGroup>

          <SectionHeader title="Preferences" />
          <SettingGroup>
            <SettingRow
              icon={<Moon size={18} color={colors['muted-foreground']} />}
              title="Dark mode"
              description={theme === 'dark' ? 'Dark theme' : 'Light theme'}
              trailing={
                <Switch
                  checked={theme === 'dark'}
                  onChange={(v) => setTheme(v ? 'dark' : 'light')}
                  label="Dark mode"
                />
              }
            />
          </SettingGroup>

          {canManageFleet ? (
            <>
              <SectionHeader title="Workspace" />
              <SettingGroup>
                <SettingRow
                  icon={<Truck size={18} color={colors['muted-foreground']} />}
                  title="Vehicles in scope"
                  description={`${vehicles.length} vehicle${vehicles.length === 1 ? '' : 's'}`}
                />
                <SettingRow
                  icon={<User size={18} color={colors['muted-foreground']} />}
                  title="Drivers in scope"
                  description={`${drivers.length} driver${drivers.length === 1 ? '' : 's'}`}
                />
              </SettingGroup>
            </>
          ) : null}

          {isDriver ? (
            <>
              <SectionHeader title="My assignment" />
              <SettingGroup>
                <SettingRow
                  icon={<Truck size={18} color={colors['muted-foreground']} />}
                  title="Assigned vehicle"
                  description={
                    assignedVehicle
                      ? `${assignedVehicle.name} · ${assignedVehicle.plate}`
                      : myDriver
                        ? 'No vehicle linked yet'
                        : 'Driver profile not linked to this login'
                  }
                />
                <SettingRow
                  icon={<MapPin size={18} color={colors['muted-foreground']} />}
                  title="Driver profile"
                  description={myDriver ? myDriver.name : 'Ask admin to link your user'}
                />
              </SettingGroup>
            </>
          ) : null}

          {isCustomer ? (
            <>
              <SectionHeader title="My shipments" />
              <SettingGroup>
                <SettingRow
                  icon={<Package size={18} color={colors['muted-foreground']} />}
                  title="Active shipments"
                  description={`${activeShipments} in progress`}
                />
              </SettingGroup>
            </>
          ) : null}

          <SectionHeader title="Support" />
          <SettingGroup>
            <SettingRow
              icon={<Shield size={18} color={colors['muted-foreground']} />}
              title="Privacy policy"
              onPress={() => openLink(PRIVACY_URL, 'privacy policy')}
              trailing={<ChevronRight size={16} color={colors['muted-foreground']} />}
            />
            <SettingRow
              icon={<Shield size={18} color={colors['muted-foreground']} />}
              title="Terms of service"
              onPress={() => openLink(TERMS_URL, 'terms')}
              trailing={<ChevronRight size={16} color={colors['muted-foreground']} />}
            />
          </SettingGroup>

          <TouchableOpacity onPress={() => setConfirmSignOut(true)} style={styles.logoutButton}>
            <View style={[styles.logoutContent, { backgroundColor: `${colors.destructive}15` }]}>
              <LogOut size={18} color={colors.destructive} />
              <Text style={[styles.logoutText, { color: colors.destructive }]}>Sign out</Text>
            </View>
          </TouchableOpacity>

          <Text style={[styles.versionText, { color: colors['muted-foreground'] }]}>
            Cargo Fleet v{appVersion}
          </Text>
            </>
          )}
        </View>
      </ScrollView>

      <Modal visible={editOpen} animationType="slide" transparent onRequestClose={closeEdit}>
        <KeyboardAvoidingView
          style={styles.modalRoot}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable style={styles.modalBackdrop} onPress={closeEdit} />
          <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: colors.foreground }]}>Edit profile</Text>
              <TouchableOpacity onPress={closeEdit} hitSlop={12} disabled={isSubmitting}>
                <X size={22} color={colors['muted-foreground']} />
              </TouchableOpacity>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sheetBody}
            >
              {field('Display name', name, setName, {
                placeholder: 'Your name',
                autoCapitalize: 'words',
              })}
              <Text style={[styles.emailHint, { color: colors['muted-foreground'] }]}>
                Email · {user?.email ?? '—'} (cannot be changed here)
              </Text>

              <Text style={[styles.sectionHint, { color: colors.foreground }]}>
                Change password (optional)
              </Text>
              {field('Current password', currentPassword, setCurrentPassword, {
                secure: true,
                placeholder: 'Required to change password',
              })}
              {field('New password', newPassword, setNewPassword, {
                secure: true,
                placeholder: 'At least 6 characters',
              })}
              {field('Confirm new password', confirmPassword, setConfirmPassword, {
                secure: true,
                placeholder: 'Repeat new password',
              })}

              {formError ? (
                <Text style={[styles.error, { color: colors.destructive }]}>{formError}</Text>
              ) : null}
            </ScrollView>

            <View style={[styles.sheetFooter, { borderTopColor: colors.border }]}>
              <TouchableOpacity
                onPress={closeEdit}
                disabled={isSubmitting}
                style={[styles.footerBtn, { borderColor: colors.border }]}
              >
                <Text style={{ color: colors.foreground, fontWeight: '600', fontSize: 14 }}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={submitEdit}
                disabled={isSubmitting}
                style={[styles.footerBtn, styles.footerPrimary, { backgroundColor: colors.primary }]}
              >
                <Text
                  style={{ color: colors['primary-foreground'], fontWeight: '600', fontSize: 14 }}
                >
                  {isSubmitting ? 'Saving…' : 'Save changes'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <ConfirmDialog
        visible={confirmSignOut}
        title="Sign out"
        message="Sign out of Cargo Fleet on this device?"
        confirmLabel="Sign out"
        cancelLabel="Cancel"
        destructive
        busy={signingOut}
        onCancel={() => {
          if (!signingOut) setConfirmSignOut(false);
        }}
        onConfirm={performSignOut}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 24, gap: 20 },
  profileHeader: { alignItems: 'center', gap: 8, paddingBottom: 12 },
  profileName: { fontSize: 18, fontWeight: '600', marginTop: 12 },
  profileRole: { fontSize: 12 },
  editBtn: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  editBtnText: { fontSize: 13, fontWeight: '600' },
  logoutButton: { marginTop: 8 },
  logoutContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
  },
  logoutText: { fontSize: 13, fontWeight: '600' },
  versionText: { fontSize: 11, textAlign: 'center', marginTop: 8 },
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 8,
  },
  sheetTitle: { fontSize: 18, fontWeight: '700' },
  sheetBody: { paddingHorizontal: 20, paddingBottom: 12 },
  field: { marginBottom: 12 },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  emailHint: { fontSize: 12, marginBottom: 16 },
  sectionHint: { fontSize: 14, fontWeight: '600', marginBottom: 10, marginTop: 4 },
  error: { fontSize: 12, marginTop: 4 },
  sheetFooter: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  footerPrimary: { borderWidth: 0 },
});
