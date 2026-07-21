import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Plus, Pencil, Trash2, X, MoreVertical, Play, CheckCircle2, PauseCircle, RotateCcw, Route } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useFleetData } from '../context/FleetDataContext';
import { ModuleScreen } from '../components/ModuleScreen';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ActionSheet, type ActionSheetItem } from '../components/ActionSheet';
import { Card, Pill, ProgressBar } from '../components/primitives';
import { can } from '../config/permissions';
import type { ApiTrip } from '../services/fleetService';
import type { Nav } from '../types/navigation';

const statusTone = {
  'in-transit': 'info',
  scheduled: 'neutral',
  completed: 'success',
  delayed: 'danger',
} as const;

type TripFilter = 'all' | ApiTrip['status'];

const FILTERS: { key: TripFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'in-transit', label: 'Running' },
  { key: 'scheduled', label: 'Not started' },
  { key: 'delayed', label: 'Delayed' },
  { key: 'completed', label: 'Completed' },
];

const emptyForm = {
  origin: '',
  destination: '',
  cargo: '',
  distance: '',
  departAt: '',
  arriveAt: '',
  vehicleId: null as string | null,
  driverId: null as string | null,
};

interface TripsScreenProps {
  nav?: Nav;
}

export function TripsScreen({ nav }: TripsScreenProps) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { trips, vehicles, drivers, loading, offline, refresh, setTripStatus, createTrip, updateTrip, deleteTrip } =
    useFleetData();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<TripFilter>('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<ApiTrip | null>(null);
  const [deletingTrip, setDeletingTrip] = useState<ApiTrip | null>(null);
  const [menuTrip, setMenuTrip] = useState<ApiTrip | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const canDrive = can(user, 'trips:drive');
  const canManage = can(user, 'trips:manage');
  const isEditing = !!editingTrip;

  const availableVehicles = useMemo(() => {
    const base = vehicles.filter((v) => v.status !== 'maintenance');
    if (!editingTrip?.vehicleId) return base;
    const current = vehicles.find((v) => v.id === editingTrip.vehicleId);
    if (current && !base.some((v) => v.id === current.id)) {
      return [current, ...base];
    }
    return base;
  }, [vehicles, editingTrip]);

  const filterCounts = useMemo(() => {
    const counts: Record<TripFilter, number> = {
      all: trips.length,
      'in-transit': 0,
      scheduled: 0,
      delayed: 0,
      completed: 0,
    };
    for (const t of trips) counts[t.status] += 1;
    return counts;
  }, [trips]);

  const filteredTrips = useMemo(
    () => (filter === 'all' ? trips : trips.filter((t) => t.status === filter)),
    [trips, filter],
  );

  const openCreate = () => {
    setEditingTrip(null);
    setForm(emptyForm);
    setFormError(null);
    setEditorOpen(true);
  };

  const openEdit = (trip: ApiTrip) => {
    setEditingTrip(trip);
    setForm({
      origin: trip.origin,
      destination: trip.destination,
      cargo: trip.cargo ?? '',
      distance: trip.distance ? String(trip.distance) : '',
      departAt: trip.departAt ?? '',
      arriveAt: trip.arriveAt ?? '',
      vehicleId: trip.vehicleId,
      driverId: trip.driverId,
    });
    setFormError(null);
    setEditorOpen(true);
  };

  const closeEditor = () => {
    if (saving) return;
    setEditorOpen(false);
    setEditingTrip(null);
    setFormError(null);
  };

  const submitEditor = async () => {
    const origin = form.origin.trim();
    const destination = form.destination.trim();
    if (!origin || !destination) {
      setFormError('Origin and destination are required');
      return;
    }
    const distance = form.distance.trim() ? Number(form.distance) : undefined;
    if (distance !== undefined && (Number.isNaN(distance) || distance < 0)) {
      setFormError('Distance must be a valid number');
      return;
    }

    const payload = {
      origin,
      destination,
      cargo: form.cargo.trim() || undefined,
      distance,
      departAt: form.departAt.trim() || undefined,
      arriveAt: form.arriveAt.trim() || undefined,
      vehicleId: form.vehicleId,
      driverId: form.driverId,
    };

    setSaving(true);
    setFormError(null);
    try {
      if (editingTrip) {
        await updateTrip(editingTrip.id, payload);
      } else {
        await createTrip(payload);
      }
      setEditorOpen(false);
      setEditingTrip(null);
      setForm(emptyForm);
    } catch {
      setFormError(editingTrip ? 'Could not update trip. Try again.' : 'Could not create trip. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (trip: ApiTrip) => {
    setDeletingTrip(trip);
  };

  const closeDelete = () => {
    if (deleting) return;
    setDeletingTrip(null);
  };

  const performDelete = async () => {
    if (!deletingTrip) return;
    setDeleting(true);
    setBusyId(deletingTrip.id);
    try {
      await deleteTrip(deletingTrip.id);
      setDeletingTrip(null);
    } catch {
      // snackbar communicates issues
    } finally {
      setDeleting(false);
      setBusyId(null);
    }
  };

  const act = async (trip: ApiTrip, status: ApiTrip['status']) => {
    setBusyId(trip.id);
    try {
      await setTripStatus(trip.id, status);
    } catch {
      // snackbar communicates issues
    } finally {
      setBusyId(null);
    }
  };

  const menuItemsFor = (trip: ApiTrip): ActionSheetItem[] => {
    const items: ActionSheetItem[] = [];

    if (canDrive || canManage) {
      if (trip.status === 'scheduled') {
        items.push({
          key: 'start',
          label: 'Start trip',
          icon: Play,
          onPress: () => act(trip, 'in-transit'),
        });
      }
      if (trip.status === 'in-transit') {
        items.push({
          key: 'complete',
          label: 'Complete',
          icon: CheckCircle2,
          onPress: () => act(trip, 'completed'),
        });
        if (canManage) {
          items.push({
            key: 'delay',
            label: 'Mark delayed',
            icon: PauseCircle,
            onPress: () => act(trip, 'delayed'),
          });
        }
      }
      if (trip.status === 'delayed') {
        items.push({
          key: 'resume',
          label: 'Resume',
          icon: RotateCcw,
          onPress: () => act(trip, 'in-transit'),
        });
      }
    }

    if (canManage) {
      items.push({
        key: 'map',
        label: 'View on map',
        icon: Route,
        onPress: () => nav?.openTrip(trip.id),
      });
      items.push({
        key: 'edit',
        label: 'Edit',
        icon: Pencil,
        onPress: () => openEdit(trip),
      });
      items.push({
        key: 'delete',
        label: 'Delete',
        icon: Trash2,
        destructive: true,
        onPress: () => confirmDelete(trip),
      });
    } else if (nav) {
      items.push({
        key: 'map',
        label: 'View on map',
        icon: Route,
        onPress: () => nav.openTrip(trip.id),
      });
    }

    return items;
  };

  const field = (
    label: string,
    key: keyof typeof emptyForm,
    opts?: { placeholder?: string; keyboardType?: 'default' | 'numeric' },
  ) => (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: colors['muted-foreground'] }]}>{label}</Text>
      <TextInput
        value={String(form[key] ?? '')}
        onChangeText={(v) => setForm((f) => ({ ...f, [key]: v }))}
        placeholder={opts?.placeholder}
        placeholderTextColor={colors['muted-foreground']}
        keyboardType={opts?.keyboardType ?? 'default'}
        style={[
          styles.input,
          {
            color: colors.foreground,
            borderColor: colors.border,
            backgroundColor: colors.card,
          },
        ]}
      />
    </View>
  );

  return (
    <View style={styles.root}>
      <ModuleScreen loading={loading} offline={offline} onRefresh={refresh}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {FILTERS.map((f) => {
            const selected = filter === f.key;
            const count = filterCounts[f.key];
            return (
              <TouchableOpacity
                key={f.key}
                onPress={() => setFilter(f.key)}
                style={[
                  styles.filterChip,
                  {
                    borderColor: selected ? colors.primary : colors.border,
                    backgroundColor: selected ? colors.primary : colors.card,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: selected ? colors['primary-foreground'] : colors.foreground,
                  }}
                >
                  {f.label}
                  {count > 0 || f.key === 'all' ? ` (${count})` : ''}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={[styles.list, canManage && styles.listPad]}>
          {filteredTrips.map((t) => {
            const vehicle = vehicles.find((v) => v.id === t.vehicleId);
            const driver = drivers.find((d) => d.id === t.driverId);
            const menuItems = menuItemsFor(t);
            const showMenu = menuItems.length > 0;
            return (
              <Card key={t.id}>
                <View style={styles.headerRow}>
                  <TouchableOpacity
                    style={styles.cardPress}
                    activeOpacity={0.85}
                    onPress={() => nav?.openTrip(t.id)}
                    disabled={!nav}
                  >
                    <Text style={[styles.ref, { color: colors.foreground }]}>{t.ref}</Text>
                  </TouchableOpacity>
                  <View style={styles.headerRight}>
                    <Pill tone={statusTone[t.status]}>{t.status}</Pill>
                    {showMenu ? (
                      <TouchableOpacity
                        accessibilityLabel={`Manage ${t.ref}`}
                        onPress={() => setMenuTrip(t)}
                        disabled={busyId === t.id}
                        hitSlop={8}
                        style={[
                          styles.menuBtn,
                          { borderColor: colors.border, backgroundColor: colors.secondary },
                        ]}
                      >
                        <MoreVertical size={16} color={colors.foreground} />
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => nav?.openTrip(t.id)}
                  disabled={!nav}
                >
                  <Text style={[styles.route, { color: colors.foreground }]}>
                    {t.origin} → {t.destination}
                  </Text>
                  <Text style={[styles.meta, { color: colors['muted-foreground'] }]}>
                    {vehicle?.name ?? 'No vehicle'} · {driver?.name ?? 'Unassigned'} · {t.distance}{' '}
                    mi
                  </Text>
                  <Text style={[styles.meta, { color: colors['muted-foreground'] }]}>
                    {t.departAt} → {t.arriveAt} · {t.cargo}
                  </Text>
                  {t.status !== 'scheduled' && (
                    <View style={styles.progressRow}>
                      <ProgressBar value={t.progress} style={{ flex: 1 }} />
                      <Text style={[styles.meta, { color: colors['muted-foreground'] }]}>
                        {busyId === t.id ? '…' : `${t.progress}%`}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              </Card>
            );
          })}
          {filteredTrips.length === 0 && (
            <Text style={{ color: colors['muted-foreground'], fontSize: 12 }}>
              {trips.length === 0 ? 'No trips yet.' : 'No trips match this filter.'}
            </Text>
          )}
        </View>
      </ModuleScreen>

      {canManage ? (
        <TouchableOpacity
          accessibilityLabel="Add trip"
          onPress={openCreate}
          style={[styles.fab, { backgroundColor: colors.primary }]}
          activeOpacity={0.85}
        >
          <Plus size={24} color={colors['primary-foreground']} strokeWidth={2.5} />
        </TouchableOpacity>
      ) : null}

      <ActionSheet
        visible={!!menuTrip}
        title={menuTrip?.ref}
        subtitle={menuTrip ? `${menuTrip.origin} → ${menuTrip.destination}` : undefined}
        items={menuTrip ? menuItemsFor(menuTrip) : []}
        onClose={() => setMenuTrip(null)}
      />

      <ConfirmDialog
        visible={!!deletingTrip}
        title="Delete trip"
        message={`Delete ${deletingTrip?.ref ?? 'this trip'}? This cannot be undone.`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        busy={deleting}
        onCancel={closeDelete}
        onConfirm={performDelete}
      />

      <Modal visible={editorOpen} animationType="slide" transparent onRequestClose={closeEditor}>
        <KeyboardAvoidingView
          style={styles.modalRoot}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable style={styles.modalBackdrop} onPress={closeEditor} />
          <View style={[styles.sheet, { backgroundColor: colors.card }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: colors.foreground }]}>
                {isEditing ? `Edit ${editingTrip?.ref ?? 'trip'}` : 'Add trip'}
              </Text>
              <TouchableOpacity onPress={closeEditor} hitSlop={12} disabled={saving}>
                <X size={22} color={colors['muted-foreground']} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sheetBody}
              keyboardShouldPersistTaps="handled"
            >
              {field('Origin *', 'origin', { placeholder: 'e.g. Chicago IL' })}
              {field('Destination *', 'destination', { placeholder: 'e.g. Dallas TX' })}
              {field('Cargo', 'cargo', { placeholder: 'e.g. Electronics' })}
              {field('Distance (mi)', 'distance', {
                placeholder: '0',
                keyboardType: 'numeric',
              })}
              {field('Depart', 'departAt', { placeholder: 'e.g. Mon 08:00' })}
              {field('Arrive', 'arriveAt', { placeholder: 'e.g. Tue 14:00' })}

              <Text style={[styles.fieldLabel, { color: colors['muted-foreground'] }]}>
                Vehicle
              </Text>
              <View style={styles.chips}>
                <TouchableOpacity
                  onPress={() => setForm((f) => ({ ...f, vehicleId: null }))}
                  style={[
                    styles.chip,
                    {
                      borderColor: colors.border,
                      backgroundColor: !form.vehicleId ? colors.primary : 'transparent',
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: !form.vehicleId ? colors['primary-foreground'] : colors.foreground,
                    }}
                  >
                    Unassigned
                  </Text>
                </TouchableOpacity>
                {availableVehicles.map((v) => {
                  const selected = form.vehicleId === v.id;
                  return (
                    <TouchableOpacity
                      key={v.id}
                      onPress={() => setForm((f) => ({ ...f, vehicleId: v.id }))}
                      style={[
                        styles.chip,
                        {
                          borderColor: colors.border,
                          backgroundColor: selected ? colors.primary : 'transparent',
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '600',
                          color: selected ? colors['primary-foreground'] : colors.foreground,
                        }}
                      >
                        {v.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={[styles.fieldLabel, { color: colors['muted-foreground'], marginTop: 12 }]}>
                Driver
              </Text>
              <View style={styles.chips}>
                <TouchableOpacity
                  onPress={() => setForm((f) => ({ ...f, driverId: null }))}
                  style={[
                    styles.chip,
                    {
                      borderColor: colors.border,
                      backgroundColor: !form.driverId ? colors.primary : 'transparent',
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: !form.driverId ? colors['primary-foreground'] : colors.foreground,
                    }}
                  >
                    Unassigned
                  </Text>
                </TouchableOpacity>
                {drivers.map((d) => {
                  const selected = form.driverId === d.id;
                  return (
                    <TouchableOpacity
                      key={d.id}
                      onPress={() => setForm((f) => ({ ...f, driverId: d.id }))}
                      style={[
                        styles.chip,
                        {
                          borderColor: colors.border,
                          backgroundColor: selected ? colors.primary : 'transparent',
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '600',
                          color: selected ? colors['primary-foreground'] : colors.foreground,
                        }}
                      >
                        {d.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {formError ? (
                <Text style={[styles.error, { color: colors.destructive }]}>{formError}</Text>
              ) : null}
            </ScrollView>

            <View style={[styles.sheetFooter, { borderTopColor: colors.border }]}>
              <TouchableOpacity
                onPress={closeEditor}
                disabled={saving}
                style={[styles.footerBtn, { borderColor: colors.border }]}
              >
                <Text style={{ color: colors.foreground, fontWeight: '600', fontSize: 14 }}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={submitEditor}
                disabled={saving}
                style={[styles.footerBtn, styles.footerPrimary, { backgroundColor: colors.primary }]}
              >
                <Text style={{ color: colors['primary-foreground'], fontWeight: '600', fontSize: 14 }}>
                  {saving ? (isEditing ? 'Saving…' : 'Creating…') : isEditing ? 'Save changes' : 'Create trip'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 8 },
  filterChip: {
    borderWidth: 1,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 14,
    flexShrink: 0,
  },
  list: { gap: 16 },
  listPad: { paddingBottom: 72 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardPress: { flex: 1, minWidth: 0, marginRight: 8 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  menuBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ref: { fontSize: 13, fontWeight: '600' },
  route: { fontSize: 14, fontWeight: '600', marginTop: 8 },
  meta: { fontSize: 11, marginTop: 4 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    maxHeight: '92%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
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
  sheetBody: { paddingHorizontal: 20, paddingBottom: 16, gap: 4 },
  field: { marginBottom: 10 },
  fieldLabel: { fontSize: 11, fontWeight: '600', marginBottom: 6, textTransform: 'uppercase' },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  chip: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  error: { fontSize: 12, marginTop: 12 },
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
