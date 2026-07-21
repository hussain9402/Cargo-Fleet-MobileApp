import { useCallback, useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import * as Location from 'expo-location';
import { useAuth } from '../context/AuthContext';
import { useFleetData } from '../context/FleetDataContext';
import { usePreferences } from '../context/PreferencesContext';
import { can } from '../config/permissions';
import { reportLiveLocation } from '../services/fleetService';
import { devWarn } from '../utils/devLog';

const REPORT_INTERVAL_MS = 10_000;

/**
 * Driver-only: while on an active trip, stream GPS to the backend
 * so managers can see this vehicle live on the map.
 * Managers / other roles never report location.
 */
export function LiveLocationReporter() {
  const { accessToken, user, phase } = useAuth();
  const { trips, drivers, patchVehicle } = useFleetData();
  const reportingRef = useRef(false);
  const watchSubRef = useRef<Location.LocationSubscription | null>(null);
  const lastSentRef = useRef(0);
  const latestCoordRef = useRef<{
    lat: number;
    lng: number;
    heading: number | null;
    speed: number | null;
  } | null>(null);

  const isDriver = !!user && can(user, 'trips:drive');
  const myDriver =
    isDriver && user
      ? drivers.find((d) => d.userId && d.userId === user.id)
      : undefined;
  const activeTrip = myDriver
    ? trips.find(
        (t) =>
          (t.status === 'in-transit' || t.status === 'delayed') &&
          t.driverId === myDriver.id,
      )
    : undefined;

  const { liveLocationSharing } = usePreferences();

  const canReport =
    phase === 'app' &&
    !!accessToken &&
    isDriver &&
    !!myDriver &&
    !!activeTrip &&
    liveLocationSharing;

  const sendIfDue = useCallback(async () => {
    if (!accessToken || !activeTrip || !latestCoordRef.current) return;
    const now = Date.now();
    if (now - lastSentRef.current < REPORT_INTERVAL_MS) return;
    if (reportingRef.current) return;

    reportingRef.current = true;
    lastSentRef.current = now;
    const coord = latestCoordRef.current;
    try {
      const result = await reportLiveLocation(accessToken, {
        lat: coord.lat,
        lng: coord.lng,
        heading: coord.heading ?? undefined,
        speed: coord.speed != null ? Math.round(coord.speed * 2.23694) : undefined, // m/s → mph
        tripId: activeTrip.id,
      });
      patchVehicle(result.vehicle);
    } catch (err) {
      // Silent — avoid spamming the driver; map will just lag until next success
      devWarn('Live location report failed', err);
    } finally {
      reportingRef.current = false;
    }
  }, [accessToken, activeTrip, patchVehicle]);

  useEffect(() => {
    let cancelled = false;
    let interval: ReturnType<typeof setInterval> | null = null;

    async function start() {
      if (!canReport) return;

      const services = await Location.hasServicesEnabledAsync();
      if (!services || cancelled) return;

      let perm = await Location.getForegroundPermissionsAsync();
      if (perm.status !== Location.PermissionStatus.GRANTED) {
        perm = await Location.requestForegroundPermissionsAsync();
      }
      if (perm.status !== Location.PermissionStatus.GRANTED || cancelled) return;

      watchSubRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: REPORT_INTERVAL_MS,
          distanceInterval: 25,
        },
        (pos) => {
          latestCoordRef.current = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            heading: pos.coords.heading ?? null,
            speed: pos.coords.speed ?? null,
          };
          void sendIfDue();
        },
      );

      interval = setInterval(() => {
        void sendIfDue();
      }, REPORT_INTERVAL_MS);
    }

    void start();

    const onAppState = (state: AppStateStatus) => {
      if (state === 'active') void sendIfDue();
    };
    const sub = AppState.addEventListener('change', onAppState);

    return () => {
      cancelled = true;
      sub.remove();
      if (interval) clearInterval(interval);
      watchSubRef.current?.remove();
      watchSubRef.current = null;
    };
  }, [canReport, sendIfDue]);

  return null;
}
