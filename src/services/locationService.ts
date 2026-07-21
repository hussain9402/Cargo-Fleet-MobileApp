import * as Location from 'expo-location';
import type { LatLng } from './osmService';

export type LiveLocationResult =
  | { ok: true; coord: LatLng }
  | { ok: false; reason: 'denied' | 'unavailable' | 'error'; message: string };

/**
 * Request permission (if needed) and return the device's current GPS position.
 */
export async function getLiveLocation(): Promise<LiveLocationResult> {
  try {
    const services = await Location.hasServicesEnabledAsync();
    if (!services) {
      return {
        ok: false,
        reason: 'unavailable',
        message: 'Turn on location services to use live location.',
      };
    }

    const current = await Location.getForegroundPermissionsAsync();
    let status = current.status;
    if (status !== Location.PermissionStatus.GRANTED) {
      const requested = await Location.requestForegroundPermissionsAsync();
      status = requested.status;
    }

    if (status !== Location.PermissionStatus.GRANTED) {
      return {
        ok: false,
        reason: 'denied',
        message: 'Location permission is required. Enable it in Settings.',
      };
    }

    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    return {
      ok: true,
      coord: {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      },
    };
  } catch {
    return {
      ok: false,
      reason: 'error',
      message: 'Unable to read your current location.',
    };
  }
}
