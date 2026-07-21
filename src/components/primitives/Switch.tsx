import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useTheme } from '../../theme/ThemeContext';

interface SwitchProps {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  disabled?: boolean;
}

const TRACK_W = 50;
const TRACK_H = 30;
const THUMB = 24;
const PAD = 3;
const TRAVEL = TRACK_W - THUMB - PAD * 2;

export function Switch({ checked, onChange, label, disabled = false }: SwitchProps) {
  const { colors, theme } = useTheme();
  const progress = useSharedValue(checked ? 1 : 0);

  useEffect(() => {
    progress.value = withSpring(checked ? 1 : 0, {
      damping: 16,
      stiffness: 240,
      mass: 0.55,
    });
  }, [checked, progress]);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: PAD + progress.value * TRAVEL }],
  }));

  const trackOff = theme === 'dark' ? '#2C2C2C' : '#E2E8F0';
  const trackBorder = checked
    ? colors.primary
    : theme === 'dark'
      ? 'rgba(255,255,255,0.10)'
      : '#C9D4EA';

  return (
    <Pressable
      onPress={() => {
        if (!disabled) onChange(!checked);
      }}
      disabled={disabled}
      hitSlop={10}
      accessibilityRole="switch"
      accessibilityState={{ checked, disabled }}
      accessibilityLabel={label}
      style={({ pressed }) => [
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <View
        style={[
          styles.track,
          {
            backgroundColor: checked ? colors.primary : trackOff,
            borderColor: trackBorder,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.thumb,
            thumbStyle,
            {
              backgroundColor: '#FFFFFF',
              shadowColor: theme === 'dark' ? '#000000' : '#0F172A',
            },
          ]}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: TRACK_W,
    height: TRACK_H,
    borderRadius: TRACK_H / 2,
    borderWidth: 1,
    justifyContent: 'center',
    overflow: 'visible',
  },
  thumb: {
    position: 'absolute',
    top: (TRACK_H - THUMB) / 2 - 1,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  pressed: {
    opacity: 0.88,
  },
  disabled: {
    opacity: 0.4,
  },
});
