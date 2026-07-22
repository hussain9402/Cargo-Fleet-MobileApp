import React, { useEffect, useState } from 'react';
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
import { Fuel, Gauge, Navigation, X } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useFleetData } from '../context/FleetDataContext';
import { useAddAction, useScreenAddAction } from '../context/AddActionContext';
import { ModuleScreen } from '../components/ModuleScreen';
import { Card, StatusBadge } from '../components/primitives';
import { can } from '../config/permissions';
import type { ApiVehicle } from '../services/fleetService';
import { getApiErrorMessage } from '../utils/apiError';

const NEXT_STATUS: Record<ApiVehicle['status'], ApiVehicle['status']> = {
  moving: 'idle',
  idle: 'maintenance',
  maintenance: 'offline',
  offline: 'moving',
};

const emptyForm = { name: '', plate: '', model: '' };

export function VehiclesScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { vehicles, drivers, loading, offline, refresh, setVehicleStatus, createVehicle } =
    useFleetData();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const canManageStatus = can(user, 'vehicles:manage') || can(user, 'vehicles:maintenance');
  const canAdd = can(user, 'vehicles:manage');

  const cycleStatus = async (v: ApiVehicle) => {
    setBusyId(v.id);
    try {
      await setVehicleStatus(v.id, NEXT_STATUS[v.status]);
    } catch {
      // snackbar communicates issues
    } finally {
      setBusyId(null);
    }
  };

  const openCreate = () => {
    setForm(emptyForm);
    setFormError(null);
    setEditorOpen(true);
  };

  useScreenAddAction(canAdd, openCreate, 'Add vehicle');

  const { consumeCreateIntent } = useAddAction();
  useEffect(() => {
    if (!canAdd) return;
    if (consumeCreateIntent('vehicle')) openCreate();
  }, [canAdd, consumeCreateIntent]);

  const closeEditor = () => {
    if (saving) return;
    setEditorOpen(false);
    setFormError(null);
  };

  const submitCreate = async () => {
    const name = form.name.trim();
    const plate = form.plate.trim();
    const model = form.model.trim();
    if (!name || !plate || !model) {
      setFormError('Name, plate, and model are required');
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      await createVehicle({ name, plate, model });
      setEditorOpen(false);
      setForm(emptyForm);
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Could not add vehicle. Try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      <ModuleScreen loading={loading} offline={offline} onRefresh={refresh} skeleton="list">
        <View style={styles.list}>
          {vehicles.map((v) => {
            const driver = drivers.find((d) => d.id === v.driverId);
            return (
              <Card key={v.id}>
                <View style={styles.row}>
                  <View style={[styles.icon, { backgroundColor: colors.muted }]}>
                    <Navigation size={16} color={colors['muted-foreground']} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.nameRow}>
                      <Text style={[styles.name, { color: colors.foreground }]}>{v.name}</Text>
                      <StatusBadge status={v.status} />
                    </View>
                    <Text style={[styles.meta, { color: colors['muted-foreground'] }]} numberOfLines={1}>
                      {v.plate} · {v.model}
                    </Text>
                    <Text style={[styles.meta, { color: colors['muted-foreground'] }]} numberOfLines={1}>
                      {driver ? driver.name : 'Unassigned'} · {v.location || '—'}
                    </Text>
                  </View>
                </View>

                <View style={styles.statsRow}>
                  <View style={styles.stat}>
                    <Fuel size={12} color={colors['muted-foreground']} />
                    <Text style={[styles.statText, { color: colors['muted-foreground'] }]}>
                      {v.fuel}%
                    </Text>
                  </View>
                  <View style={styles.stat}>
                    <Gauge size={12} color={colors['muted-foreground']} />
                    <Text style={[styles.statText, { color: colors['muted-foreground'] }]}>
                      Health {v.health}%
                    </Text>
                  </View>
                  <Text style={[styles.statText, { color: colors['muted-foreground'] }]}>
                    Service: {v.nextService || '—'}
                  </Text>
                </View>

                {canManageStatus ? (
                  <TouchableOpacity
                    onPress={() => cycleStatus(v)}
                    disabled={busyId === v.id}
                    style={[styles.actionBtn, { borderColor: colors.border }]}
                  >
                    <Text style={[styles.actionText, { color: colors.primary }]}>
                      {busyId === v.id ? 'Updating…' : `Set to ${NEXT_STATUS[v.status]}`}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </Card>
            );
          })}
          {vehicles.length === 0 && (
            <Text style={{ color: colors['muted-foreground'], fontSize: 12 }}>No vehicles yet.</Text>
          )}
        </View>
      </ModuleScreen>

      <Modal visible={editorOpen} animationType="slide" transparent onRequestClose={closeEditor}>
        <KeyboardAvoidingView
          style={styles.modalRoot}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable style={styles.modalBackdrop} onPress={closeEditor} />
          <View style={[styles.sheet, { backgroundColor: colors.card }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: colors.foreground }]}>Add vehicle</Text>
              <TouchableOpacity onPress={closeEditor} hitSlop={12} disabled={saving}>
                <X size={22} color={colors['muted-foreground']} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sheetBody}
              keyboardShouldPersistTaps="handled"
            >
              {(
                [
                  ['Name *', 'name', 'e.g. Truck 12'],
                  ['Plate *', 'plate', 'e.g. CA-4821'],
                  ['Model *', 'model', 'e.g. Freightliner Cascadia'],
                ] as const
              ).map(([label, key, placeholder]) => (
                <View key={key} style={styles.field}>
                  <Text style={[styles.fieldLabel, { color: colors['muted-foreground'] }]}>
                    {label}
                  </Text>
                  <TextInput
                    value={form[key]}
                    onChangeText={(v) => setForm((f) => ({ ...f, [key]: v }))}
                    placeholder={placeholder}
                    placeholderTextColor={colors['muted-foreground']}
                    autoCapitalize={key === 'plate' ? 'characters' : 'words'}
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
              ))}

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
                onPress={submitCreate}
                disabled={saving}
                style={[styles.footerBtn, styles.footerPrimary, { backgroundColor: colors.primary }]}
              >
                <Text
                  style={{ color: colors['primary-foreground'], fontWeight: '600', fontSize: 14 }}
                >
                  {saving ? 'Adding…' : 'Add vehicle'}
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
  list: { gap: 16 },
  row: { flexDirection: 'row', gap: 12 },
  icon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontSize: 14, fontWeight: '600' },
  meta: { fontSize: 11, marginTop: 2 },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 12, flexWrap: 'wrap' },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statText: { fontSize: 11 },
  actionBtn: {
    marginTop: 12,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
  actionText: { fontSize: 12, fontWeight: '600' },
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    maxHeight: '85%',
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
  sheetBody: { paddingHorizontal: 20, paddingBottom: 16 },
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
