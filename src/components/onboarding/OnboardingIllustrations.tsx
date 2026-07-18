import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Sparkles, Truck } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeContext';

export function TrackIllustration() {
  const { colors } = useTheme();

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.grid, { borderColor: `${colors.border}` }]}>
        <View style={[styles.path, { backgroundColor: colors.primary }]} />
        <View style={[styles.dotStart, { backgroundColor: colors.primary }]} />
        <View style={[styles.dotEnd, { backgroundColor: colors.success }]} />
        <View style={[styles.tooltip, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.tooltipIcon, { backgroundColor: `${colors.primary}18` }]}>
            <Truck size={14} color={colors.primary} />
          </View>
          <View>
            <Text style={[styles.tooltipTitle, { color: colors.foreground }]}>TRK-2841</Text>
            <Text style={[styles.tooltipSub, { color: colors['muted-foreground'] }]}>In transit · 24 mph</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

export function RouteIllustration() {
  const { colors } = useTheme();
  const stops = [
    { label: 'Depot · Oakland', time: '08:00', tone: 'primary' as const },
    { label: 'Stop · Berkeley', time: '09:10', tone: 'muted' as const },
    { label: 'Stop · El Cerrito', time: '09:45', tone: 'muted' as const },
    { label: 'Stop · Richmond', time: '10:20', tone: 'muted' as const },
    { label: 'Return · Oakland', time: '11:20', tone: 'success' as const },
  ];

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.routeHeader}>
        <Text style={[styles.routeLabel, { color: colors['muted-foreground'] }]}>OPTIMIZED ROUTE</Text>
        <View style={[styles.badge, { backgroundColor: `${colors.success}18` }]}>
          <Text style={[styles.badgeText, { color: colors.success }]}>-18% fuel</Text>
        </View>
      </View>
      <View style={styles.timeline}>
        <View style={[styles.timelineLine, { backgroundColor: colors.border }]} />
        {stops.map((stop) => (
          <View key={stop.label} style={styles.timelineRow}>
            <View
              style={[
                styles.timelineDot,
                {
                  backgroundColor:
                    stop.tone === 'primary'
                      ? colors.primary
                      : stop.tone === 'success'
                        ? colors.success
                        : colors.muted,
                },
              ]}
            />
            <Text style={[styles.timelineLabel, { color: colors.foreground }]}>{stop.label}</Text>
            <Text style={[styles.timelineTime, { color: colors['muted-foreground'] }]}>{stop.time}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function AiIllustration() {
  const { colors } = useTheme();

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.chat}>
        <View style={styles.chatRow}>
          <View style={[styles.aiAvatar, { backgroundColor: colors.foreground }]}>
            <Sparkles size={14} color={colors.card} />
          </View>
          <View style={[styles.bubbleLeft, { backgroundColor: colors.muted }]}>
            <Text style={[styles.chatText, { color: colors.foreground }]}>
              3 vehicles are overdue for service this week. Want me to schedule them?
            </Text>
          </View>
        </View>
        <View style={[styles.bubbleRight, { backgroundColor: colors.primary }]}>
          <Text style={[styles.chatTextRight, { color: colors['primary-foreground'] }]}>
            Yes, schedule for Friday.
          </Text>
        </View>
        <View style={styles.chatRow}>
          <View style={[styles.aiAvatar, { backgroundColor: colors.foreground }]}>
            <Sparkles size={14} color={colors.card} />
          </View>
          <View style={[styles.bubbleLeft, { backgroundColor: colors.muted }]}>
            <Text style={[styles.chatText, { color: colors.foreground }]}>
              Done. Booked at Northside Garage, 9–11 AM. Drivers notified.
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    width: '100%',
  },
  grid: {
    height: 200,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  path: {
    position: 'absolute',
    left: 40,
    bottom: 36,
    width: 180,
    height: 3,
    borderRadius: 2,
    transform: [{ rotate: '-28deg' }],
    opacity: 0.85,
  },
  dotStart: {
    position: 'absolute',
    left: 36,
    bottom: 32,
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  dotEnd: {
    position: 'absolute',
    right: 48,
    top: 48,
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  tooltip: {
    position: 'absolute',
    right: 24,
    top: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  tooltipIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tooltipTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  tooltipSub: {
    fontSize: 11,
    marginTop: 2,
  },
  routeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  routeLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.6,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  timeline: {
    gap: 12,
    paddingLeft: 4,
  },
  timelineLine: {
    position: 'absolute',
    left: 9,
    top: 8,
    bottom: 8,
    width: 2,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  timelineLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
  },
  timelineTime: {
    fontSize: 12,
  },
  chat: {
    gap: 12,
  },
  chatRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    maxWidth: '92%',
  },
  aiAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleLeft: {
    flex: 1,
    padding: 12,
    borderRadius: 16,
    borderTopLeftRadius: 4,
  },
  bubbleRight: {
    alignSelf: 'flex-end',
    maxWidth: '78%',
    padding: 12,
    borderRadius: 16,
    borderTopRightRadius: 4,
  },
  chatText: {
    fontSize: 13,
    lineHeight: 19,
  },
  chatTextRight: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
  },
});
