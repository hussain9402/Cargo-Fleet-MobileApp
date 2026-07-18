import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { brandColors } from '../theme/brand';

interface CargoLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  label?: string;
  variant?: 'rounded' | 'circle' | 'squircle';
  style?: ViewStyle;
  onDark?: boolean;
}

const sizes = {
  sm: { box: 36, icon: 18, label: 15 },
  md: { box: 56, icon: 28, label: 18 },
  lg: { box: 72, icon: 36, label: 22 },
} as const;

function CargoTruckIcon({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 13h11V6H3v7Zm11 0h3l3 3v0h-6m-11 0a2 2 0 1 0 4 0m7 0a2 2 0 1 0 4 0"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function getRadius(variant: CargoLogoProps['variant'], size: CargoLogoProps['size']) {
  if (variant === 'circle') return 999;
  if (variant === 'squircle') return size === 'lg' ? 20 : 14;
  return size === 'sm' ? 10 : 16;
}

export function CargoLogo({
  size = 'md',
  showLabel = false,
  label = 'Fleetwise',
  variant = 'rounded',
  style,
  onDark = false,
}: CargoLogoProps) {
  const { colors } = useTheme();
  const dim = sizes[size];
  const radius = getRadius(variant, size);
  const bg = onDark ? brandColors.primary : colors.primary;
  const iconColor = onDark ? '#FFFFFF' : colors['primary-foreground'];

  return (
    <View style={[styles.row, style]}>
      <View
        style={[
          styles.box,
          {
            width: dim.box,
            height: dim.box,
            borderRadius: radius,
            backgroundColor: bg,
          },
        ]}
      >
        <CargoTruckIcon size={dim.icon} color={iconColor} />
      </View>
      {showLabel && (
        <Text
          style={[
            styles.label,
            { color: onDark ? '#FFFFFF' : colors.foreground, fontSize: dim.label },
          ]}
        >
          {label}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  box: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontWeight: '700',
    letterSpacing: -0.4,
  },
});
