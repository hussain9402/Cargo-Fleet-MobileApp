import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';

export type SnackbarTone = 'default' | 'success' | 'error' | 'info';

export type SnackbarPayload = {
  message: string;
  tone?: SnackbarTone;
  durationMs?: number;
};

type Listener = (payload: SnackbarPayload) => void;

const listeners = new Set<Listener>();

/** Imperative API — safe to call from AuthContext and services. */
export function showSnackbar(message: string, tone: SnackbarTone = 'default', durationMs = 3200) {
  const text = message.trim();
  if (!text) return;
  const payload: SnackbarPayload = { message: text, tone, durationMs };
  listeners.forEach((fn) => fn(payload));
}

export function showErrorSnackbar(message: string, durationMs?: number) {
  showSnackbar(message, 'error', durationMs ?? 4000);
}

export function showSuccessSnackbar(message: string, durationMs?: number) {
  showSnackbar(message, 'success', durationMs ?? 3200);
}

export function showInfoSnackbar(message: string, durationMs?: number) {
  showSnackbar(message, 'info', durationMs ?? 3200);
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSnackbar() {
  return useMemo(
    () => ({
      show: showSnackbar,
      error: showErrorSnackbar,
      success: showSuccessSnackbar,
      info: showInfoSnackbar,
    }),
    [],
  );
}

export function SnackbarHost() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState<SnackbarPayload | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(24)).current;
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const queue = useRef<SnackbarPayload[]>([]);
  const busy = useRef(false);

  const hide = useCallback(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 24, duration: 180, useNativeDriver: true }),
    ]).start(() => {
      setCurrent(null);
      busy.current = false;
      const next = queue.current.shift();
      if (next) present(next);
    });
  }, [opacity, translateY]);

  const present = useCallback(
    (payload: SnackbarPayload) => {
      busy.current = true;
      setCurrent(payload);
      opacity.setValue(0);
      translateY.setValue(24);
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start();

      if (hideTimer.current) clearTimeout(hideTimer.current);
      hideTimer.current = setTimeout(() => hide(), payload.durationMs ?? 3200);
    },
    [hide, opacity, translateY],
  );

  const enqueue = useCallback(
    (payload: SnackbarPayload) => {
      if (busy.current) {
        queue.current.push(payload);
        return;
      }
      present(payload);
    },
    [present],
  );

  useEffect(() => subscribe(enqueue), [enqueue]);

  useEffect(
    () => () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    },
    [],
  );

  if (!current) return null;

  const tone = current.tone ?? 'default';
  const bg =
    tone === 'error'
      ? colors.destructive
      : tone === 'success'
        ? colors.success
        : tone === 'info'
          ? colors.primary
          : colors.foreground;
  const fg =
    tone === 'error'
      ? colors['destructive-foreground']
      : tone === 'success'
        ? colors['success-foreground']
        : tone === 'info'
          ? colors['primary-foreground']
          : colors.background;

  return (
    <View pointerEvents="box-none" style={[styles.portal, { bottom: Math.max(insets.bottom, 8) + 16 }]}>
      <Animated.View
        style={[
          styles.bar,
          {
            backgroundColor: bg,
            opacity,
            transform: [{ translateY }],
          },
        ]}
      >
        <Pressable onPress={hide} style={styles.press}>
          <Text style={[styles.text, { color: fg }]} numberOfLines={3}>
            {current.message}
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  portal: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
    elevation: 20,
  },
  bar: {
    borderRadius: 14,
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  press: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  text: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
});
