import React from 'react';
import { Image, ImageProps, ImageSource } from 'expo-image';
import { StyleProp, ImageStyle } from 'react-native';
import { devLog, devWarn } from '../utils/devLog';

interface FleetImageProps extends Omit<ImageProps, 'source' | 'style'> {
  source: ImageSource;
  style?: StyleProp<ImageStyle>;
  label?: string;
}

export function FleetImage({ source, style, label, ...props }: FleetImageProps) {
  const tag = label ?? 'image';

  return (
    <Image
      source={source}
      style={style}
      transition={200}
      onLoad={() => devLog(`${tag} loaded`)}
      onError={(event) => devWarn(`${tag} failed to load`, event.error)}
      {...props}
    />
  );
}
