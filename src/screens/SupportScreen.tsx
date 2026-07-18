import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { ModuleScreen } from '../components/ModuleScreen';
import { Card, Pill } from '../components/primitives';

type Ticket = { id: string; subject: string; status: 'open' | 'closed' };

/**
 * Tickets are kept client-side for now (no backend endpoint yet).
 * The MD documents this as a pending module.
 */
export function SupportScreen() {
  const { colors } = useTheme();
  const [tickets, setTickets] = useState<Ticket[]>([
    { id: '1', subject: 'Delivery delayed — TRP-9041', status: 'open' },
    { id: '2', subject: 'Wrong ETA shown to customer', status: 'open' },
    { id: '3', subject: 'Invoice question from customer', status: 'closed' },
  ]);
  const [subject, setSubject] = useState('');

  const addTicket = () => {
    if (!subject.trim()) return;
    setTickets((prev) => [{ id: Date.now().toString(), subject: subject.trim(), status: 'open' }, ...prev]);
    setSubject('');
  };

  const toggle = (id: string) =>
    setTickets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: t.status === 'open' ? 'closed' : 'open' } : t)),
    );

  const open = tickets.filter((t) => t.status === 'open').length;

  return (
    <ModuleScreen title="Support" subtitle={`${open} open ticket(s)`}>
      <Card>
        <TextInput
          value={subject}
          onChangeText={setSubject}
          placeholder="New ticket subject…"
          placeholderTextColor={colors['muted-foreground']}
          style={[styles.input, { color: colors.foreground, borderColor: colors.border }]}
        />
        <TouchableOpacity onPress={addTicket} style={[styles.addBtn, { backgroundColor: colors.primary }]}>
          <Text style={[styles.addText, { color: colors['primary-foreground'] }]}>Create ticket</Text>
        </TouchableOpacity>
      </Card>

      {tickets.map((t) => (
        <Card key={t.id} onPress={() => toggle(t.id)}>
          <View style={styles.row}>
            <Text style={[styles.subject, { color: colors.foreground }]} numberOfLines={2}>
              {t.subject}
            </Text>
            <Pill tone={t.status === 'open' ? 'warning' : 'success'}>{t.status}</Pill>
          </View>
          <Text style={[styles.hint, { color: colors['muted-foreground'] }]}>
            Tap to {t.status === 'open' ? 'close' : 'reopen'}
          </Text>
        </Card>
      ))}
    </ModuleScreen>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13 },
  addBtn: { marginTop: 10, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  addText: { fontSize: 13, fontWeight: '600' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  subject: { fontSize: 13, fontWeight: '600', flex: 1 },
  hint: { fontSize: 11, marginTop: 6 },
});
