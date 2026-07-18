import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Building2 } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { ModuleScreen } from '../components/ModuleScreen';
import { Card, Pill } from '../components/primitives';
import { fetchCompanies, type Company } from '../services/fleetService';
import { devWarn } from '../utils/devLog';

/**
 * Platform admin (super_admin) view: all companies on the platform.
 * Company owners see only their own company (enforced by the backend).
 */
export function AdminScreen() {
  const { colors } = useTheme();
  const { accessToken } = useAuth();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const list = await fetchCompanies(accessToken);
      setCompanies(list);
    } catch (err) {
      devWarn('Load companies failed', err);
      setError('Unable to load companies');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  return (
    <ModuleScreen
      title="Platform Admin"
      subtitle={`${companies.length} company(ies)`}
      loading={loading}
      onRefresh={load}
    >
      {error ? (
        <Card style={{ borderColor: colors.destructive }}>
          <Text style={{ color: colors.destructive, fontSize: 12 }}>{error}</Text>
        </Card>
      ) : null}

      {companies.map((c) => (
        <Card key={c.id}>
          <View style={styles.row}>
            <View style={[styles.icon, { backgroundColor: colors.muted }]}>
              <Building2 size={16} color={colors['muted-foreground']} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: colors.foreground }]}>{c.name}</Text>
              <Text style={[styles.meta, { color: colors['muted-foreground'] }]}>{c.id}</Text>
            </View>
            <Pill tone={c.status === 'active' ? 'success' : 'danger'}>{c.status}</Pill>
          </View>
        </Card>
      ))}
      {!loading && companies.length === 0 && !error && (
        <Text style={{ color: colors['muted-foreground'], fontSize: 12 }}>No companies found.</Text>
      )}
    </ModuleScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 14, fontWeight: '600' },
  meta: { fontSize: 10, marginTop: 2 },
});
