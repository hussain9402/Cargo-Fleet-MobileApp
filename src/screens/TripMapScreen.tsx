import React, { useEffect, useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ChevronLeft, Locate, MapPin, Route, Truck } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { useFleetData } from '../context/FleetDataContext';
import { OsmMap, type MapMarker, type MapRoute } from '../components/OsmMap';
import { Pill, ProgressBar } from '../components/primitives';
import { ScreenSkeleton, SkeletonBone } from '../components/Skeleton';
import {
  fetchDrivingRoute,
  geocodePlace,
  pointAlongRoute,
  type LatLng,
} from '../services/osmService';
import { getLiveLocation } from '../services/locationService';
import { isLiveLocationFresh } from '../services/fleetService';
import { showErrorSnackbar, showInfoSnackbar } from '../components/Snackbar';
import type { Nav } from '../types/navigation';

const statusTone = {
  'in-transit': 'info',
  scheduled: 'neutral',
  completed: 'success',
  delayed: 'danger',
} as const;

interface TripMapScreenProps {
  id: string;
  nav: Nav;
  onBack: () => void;
}

export function TripMapScreen({ id, nav, onBack }: TripMapScreenProps) {
  const { colors, theme } = useTheme();
  const { trips, getVehicle, getDriver, refreshQuiet, loading } = useFleetData();
  const trip = trips.find((t) => t.id === id);

  const [origin, setOrigin] = useState<LatLng | null>(null);
  const [destination, setDestination] = useState<LatLng | null>(null);
  const [routePoints, setRoutePoints] = useState<LatLng[]>([]);
  const [vehicleCoord, setVehicleCoord] = useState<LatLng | null>(null);
  const [resolving, setResolving] = useState(true);
  const [fitToken, setFitToken] = useState(0);
  const [myLocation, setMyLocation] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const [centerOn, setCenterOn] = useState<(LatLng & { zoom?: number }) | null>(null);

  const vehicle = trip?.vehicleId ? getVehicle(trip.vehicleId) : undefined;
  const driver = trip?.driverId ? getDriver(trip.driverId) : undefined;

  useEffect(() => {
    const id = setInterval(() => {
      void refreshQuiet();
    }, 10_000);
    return () => clearInterval(id);
  }, [refreshQuiet]);

  useEffect(() => {
    if (!trip) {
      setResolving(false);
      return;
    }

    let cancelled = false;
    (async () => {
      setResolving(true);
      const [o, d] = await Promise.all([
        geocodePlace(trip.origin),
        geocodePlace(trip.destination),
      ]);
      if (cancelled) return;

      const originPoint = o ? { lat: o.lat, lng: o.lng } : null;
      const destPoint = d ? { lat: d.lat, lng: d.lng } : null;
      setOrigin(originPoint);
      setDestination(destPoint);

      let points: LatLng[] = [];
      if (originPoint && destPoint) {
        const routed = await fetchDrivingRoute(originPoint, destPoint);
        if (cancelled) return;
        points = routed.points;
        setRoutePoints(points);
      } else {
        setRoutePoints([]);
      }

      // Prefer live GPS from the driver’s phone
      if (
        vehicle?.lat != null &&
        vehicle?.lng != null &&
        isLiveLocationFresh(vehicle.locationUpdatedAt)
      ) {
        if (!cancelled) setVehicleCoord({ lat: vehicle.lat, lng: vehicle.lng });
      } else if (vehicle?.location && vehicle.location !== 'Live tracking') {
        const v = await geocodePlace(vehicle.location);
        if (!cancelled && v) setVehicleCoord({ lat: v.lat, lng: v.lng });
        else if (!cancelled && vehicle.lat != null && vehicle.lng != null) {
          setVehicleCoord({ lat: vehicle.lat, lng: vehicle.lng });
        } else if (!cancelled) setVehicleCoord(null);
      } else if (vehicle?.lat != null && vehicle?.lng != null) {
        if (!cancelled) setVehicleCoord({ lat: vehicle.lat, lng: vehicle.lng });
      } else if (!cancelled) {
        setVehicleCoord(null);
      }

      if (!cancelled) {
        setResolving(false);
        setFitToken((t) => t + 1);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    trip?.id,
    trip?.origin,
    trip?.destination,
    vehicle?.location,
    vehicle?.id,
    vehicle?.lat,
    vehicle?.lng,
    vehicle?.locationUpdatedAt,
  ]);

  // Keep live pin moving without re-geocoding the whole route
  useEffect(() => {
    if (
      vehicle?.lat != null &&
      vehicle?.lng != null &&
      isLiveLocationFresh(vehicle.locationUpdatedAt)
    ) {
      setVehicleCoord({ lat: vehicle.lat, lng: vehicle.lng });
    }
  }, [vehicle?.lat, vehicle?.lng, vehicle?.locationUpdatedAt]);

  const progressPoint = useMemo(() => {
    if (!routePoints.length) return null;
    if (trip?.status === 'scheduled') return routePoints[0];
    if (trip?.status === 'completed') return routePoints[routePoints.length - 1];
    return pointAlongRoute(routePoints, trip?.progress ?? 0);
  }, [routePoints, trip?.status, trip?.progress]);

  const markers: MapMarker[] = useMemo(() => {
    const list: MapMarker[] = [];
    if (origin) {
      list.push({
        id: 'origin',
        lat: origin.lat,
        lng: origin.lng,
        label: trip?.origin ?? 'Origin',
        color: '#16A34A',
        kind: 'origin',
        selected: true,
      });
    }
    if (destination) {
      list.push({
        id: 'destination',
        lat: destination.lat,
        lng: destination.lng,
        label: trip?.destination ?? 'Destination',
        color: '#EF4444',
        kind: 'destination',
        selected: true,
      });
    }
    if (vehicleCoord) {
      list.push({
        id: 'vehicle',
        lat: vehicleCoord.lat,
        lng: vehicleCoord.lng,
        label: vehicle?.name ?? 'Vehicle',
        color: '#0045DD',
        kind: 'vehicle',
        selected: true,
      });
    } else if (progressPoint && trip?.status !== 'scheduled') {
      list.push({
        id: 'progress',
        lat: progressPoint.lat,
        lng: progressPoint.lng,
        label: `${trip?.progress ?? 0}%`,
        color: '#0045DD',
        kind: 'progress',
        selected: true,
      });
    }
    if (myLocation) {
      list.push({
        id: '__me__',
        lat: myLocation.lat,
        lng: myLocation.lng,
        label: 'You',
        color: '#0045DD',
        kind: 'user',
        selected: true,
      });
    }
    return list;
  }, [origin, destination, vehicleCoord, progressPoint, trip, vehicle?.name, myLocation]);

  const goToMyLocation = async () => {
    if (locating) return;
    setLocating(true);
    showInfoSnackbar('Getting your location…');
    const result = await getLiveLocation();
    setLocating(false);
    if (!result.ok) {
      showErrorSnackbar(result.message);
      return;
    }
    setMyLocation(result.coord);
    setCenterOn({ ...result.coord, zoom: 15 });
  };

  const routes: MapRoute[] = useMemo(() => {
    if (routePoints.length < 2) return [];
    return [{ id: 'trip-route', points: routePoints, color: '#0045DD' }];
  }, [routePoints]);

  if (!trip) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={onBack} style={styles.headerButton} accessibilityLabel="Back">
            <ChevronLeft size={20} color={colors.foreground} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Trip</Text>
          <View style={styles.headerButton} />
        </View>
        {loading ? (
          <View style={{ padding: 16, flex: 1 }}>
            <ScreenSkeleton variant="map" />
          </View>
        ) : (
          <Text style={{ color: colors['muted-foreground'], padding: 16, fontSize: 13 }}>
            This trip is not in your account scope.
          </Text>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.muted }]}>
      <View style={[styles.header, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={onBack} style={styles.headerButton} accessibilityLabel="Back">
          <ChevronLeft size={20} color={colors.foreground} />
        </TouchableOpacity>
        <View style={styles.headerTitles}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]} numberOfLines={1}>
            {trip.ref}
          </Text>
          <Text style={[styles.headerSub, { color: colors['muted-foreground'] }]} numberOfLines={1}>
            {trip.origin} → {trip.destination}
          </Text>
        </View>
        <View style={styles.headerButton} />
      </View>

      <View style={styles.mapWrap}>
        <OsmMap
          markers={markers}
          routes={routes}
          dark={theme === 'dark'}
          fitToken={fitToken}
          centerOn={centerOn}
          style={StyleSheet.absoluteFillObject}
        />

        {resolving && (
          <View style={[StyleSheet.absoluteFillObject, { backgroundColor: colors.background, zIndex: 5 }]}>
            <ScreenSkeleton variant="map" />
          </View>
        )}

        <View style={styles.mapActions}>
          <TouchableOpacity
            style={[styles.fitBtn, { backgroundColor: `${colors.card}F2`, borderColor: colors.border }]}
            onPress={() => setFitToken((t) => t + 1)}
            accessibilityLabel="Fit route"
          >
            <Route size={16} color={colors.foreground} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.fitBtn, { backgroundColor: `${colors.card}F2`, borderColor: colors.border }]}
            onPress={goToMyLocation}
            disabled={locating}
            accessibilityLabel="Go to my location"
          >
            {locating ? (
              <SkeletonBone width={16} height={16} radius={8} />
            ) : (
              <Locate size={16} color={colors.primary} />
            )}
          </TouchableOpacity>
        </View>

        <Text style={[styles.attribution, { color: colors['muted-foreground'] }]}>
          © OpenStreetMap · OSRM
        </Text>
      </View>

      <View style={styles.sheet}>
        <View style={[styles.sheetContent, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.sheetHeader}>
            <View style={[styles.sheetIcon, { backgroundColor: colors.muted }]}>
              <Route size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.sheetTitleRow}>
                <Text style={[styles.sheetTitle, { color: colors.foreground }]}>{trip.ref}</Text>
                <Pill tone={statusTone[trip.status]}>{trip.status}</Pill>
              </View>
              <Text style={[styles.sheetMeta, { color: colors['muted-foreground'] }]}>
                {vehicle?.name ?? 'No vehicle'} · {driver?.name ?? 'Unassigned'}
                {vehicle && isLiveLocationFresh(vehicle.locationUpdatedAt) ? ' · Live GPS' : ''}
              </Text>
            </View>
          </View>

          <View style={styles.stops}>
            <View style={styles.stopRow}>
              <MapPin size={14} color="#16A34A" />
              <Text style={[styles.stopText, { color: colors.foreground }]} numberOfLines={1}>
                {trip.origin}
              </Text>
            </View>
            <View style={styles.stopRow}>
              <MapPin size={14} color="#EF4444" />
              <Text style={[styles.stopText, { color: colors.foreground }]} numberOfLines={1}>
                {trip.destination}
              </Text>
            </View>
          </View>

          <View style={[styles.metrics, { backgroundColor: `${colors.muted}60` }]}>
            <View style={styles.metric}>
              <Text style={[styles.metricValue, { color: colors.foreground }]}>{trip.distance}</Text>
              <Text style={[styles.metricLabel, { color: colors['muted-foreground'] }]}>mi</Text>
            </View>
            <View style={[styles.metricDivider, { borderColor: colors.border }]} />
            <View style={styles.metric}>
              <Text style={[styles.metricValue, { color: colors.foreground }]}>{trip.progress}%</Text>
              <Text style={[styles.metricLabel, { color: colors['muted-foreground'] }]}>done</Text>
            </View>
            <View style={[styles.metricDivider, { borderColor: colors.border }]} />
            <View style={styles.metric}>
              <Text style={[styles.metricValue, { color: colors.foreground }]} numberOfLines={1}>
                {trip.arriveAt || '—'}
              </Text>
              <Text style={[styles.metricLabel, { color: colors['muted-foreground'] }]}>ETA</Text>
            </View>
          </View>

          {trip.status !== 'scheduled' ? (
            <View style={styles.progressRow}>
              <ProgressBar value={trip.progress} style={{ flex: 1 }} />
              <Text style={[styles.metricLabel, { color: colors['muted-foreground'] }]}>
                {trip.progress}%
              </Text>
            </View>
          ) : null}

          {trip.cargo ? (
            <Text style={[styles.cargo, { color: colors['muted-foreground'] }]}>Cargo · {trip.cargo}</Text>
          ) : null}

          {vehicle ? (
            <TouchableOpacity
              onPress={() => nav.openVehicle(vehicle.id)}
              style={[styles.sheetButton, { backgroundColor: colors.primary }]}
            >
              <Truck size={14} color={colors['primary-foreground']} />
              <Text style={[styles.sheetButtonText, { color: colors['primary-foreground'] }]}>
                View vehicle
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    zIndex: 10,
  },
  headerButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitles: { flex: 1, minWidth: 0 },
  headerTitle: { fontSize: 16, fontWeight: '700' },
  headerSub: { fontSize: 11, marginTop: 1 },
  mapWrap: { flex: 1, position: 'relative' },
  loadingBadge: {
    position: 'absolute',
    top: 16,
    alignSelf: 'center',
    zIndex: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  loadingText: { fontSize: 12, fontWeight: '500' },
  fitBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapActions: {
    position: 'absolute',
    right: 16,
    top: 16,
    zIndex: 20,
    gap: 8,
  },
  attribution: {
    position: 'absolute',
    left: 10,
    bottom: 8,
    zIndex: 15,
    fontSize: 9,
  },
  sheet: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    zIndex: 20,
  },
  sheetContent: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  sheetHeader: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  sheetIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  sheetTitle: { fontSize: 14, fontWeight: '700' },
  sheetMeta: { fontSize: 11, marginTop: 2 },
  stops: { marginTop: 12, gap: 8 },
  stopRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stopText: { fontSize: 13, fontWeight: '500', flex: 1 },
  metrics: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
  },
  metric: { flex: 1, alignItems: 'center' },
  metricValue: { fontSize: 13, fontWeight: '600' },
  metricLabel: { fontSize: 10, marginTop: 2 },
  metricDivider: { width: 1, borderRightWidth: 1 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  cargo: { fontSize: 11, marginTop: 10 },
  sheetButton: {
    marginTop: 12,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  sheetButtonText: { fontSize: 13, fontWeight: '600' },
});
