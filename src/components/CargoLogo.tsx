import React from 'react';
import { View, Text, StyleSheet, ViewStyle, ImageStyle } from 'react-native';
import { Image } from 'expo-image';
import { useTheme } from '../theme/ThemeContext';

interface CargoLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'hero';
  showLabel?: boolean;
  label?: string;
  variant?: 'rounded' | 'circle' | 'squircle';
  style?: ViewStyle;
  /** Force light-on-dark treatment (splash / dark screens). */
  onDark?: boolean;
}

const sizes = {
  sm: { icon: 36, label: 14 },
  md: { icon: 56, label: 16 },
  lg: { icon: 96, label: 22 },
  hero: { icon: 128, label: 26 },
} as const;

const appIcon = require('../../assets/images/icon.png');

export function CargoLogo({
  size = 'md',
  showLabel = true,
  label = 'Cargo Fleet',
  style,
  onDark = false,
}: CargoLogoProps) {
  const { colors } = useTheme();
  const dim = sizes[size];

  const imageStyle: ImageStyle = {
    width: dim.icon,
    height: dim.icon,
  };

  return (
    <View style={[styles.row, style]}>
      <Image source={appIcon} style={imageStyle} contentFit="contain" accessibilityLabel={label} />
      {showLabel && (
        <Text
          style={[
            styles.label,
            {
              color: onDark ? '#FFFFFF' : colors.foreground,
              fontSize: dim.label,
            },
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
    justifyContent: 'center',
    gap: 10,
  },
  label: {
    fontWeight: '700',
    letterSpacing: -0.4,
  },
});
