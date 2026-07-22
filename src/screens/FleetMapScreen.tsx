import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Layers, Locate, Search, Truck, X } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { useFleetData } from '../context/FleetDataContext';
import { OsmMap, type MapMarker, type MapRoute } from '../components/OsmMap';
import { StatusBadge } from '../components/primitives';
import { ScreenSkeleton, SkeletonBone } from '../components/Skeleton';
import {
  DEFAULT_REGION,
  fetchDrivingRoute,
  geocodePlace,
  lookupKnownLocation,
  offsetCoord,
  searchPlaces,
  type GeocodeResult,
  type LatLng,
} from '../services/osmService';
import { getLiveLocation } from '../services/locationService';
import { showErrorSnackbar, showInfoSnackbar } from '../components/Snackbar';
import { isLiveLocationFresh, type ApiVehicle } from '../services/fleetService';
import { useAuth } from '../context/AuthContext';
import { can } from '../config/permissions';
import type { Nav } from '../types/navigation';

type StatusFilter = 'All' | 'Moving' | 'Idle' | 'Maintenance';

const pinColor: Record<ApiVehicle['status'], string> = {
  moving: '#4CAF50',
  idle: '#FF9800',
  maintenance: '#E85D5D',
  offline: '#8A8A8A',
};

interface FleetMapScreenProps {
  nav: Nav;
}

export function FleetMapScreen({ nav }: FleetMapScreenProps) {
  const { colors, theme } = useTheme();
  const { user } = useAuth();
  const { vehicles, loading, getDriver, refreshQuiet, trips } = useFleetData();
  const isDriver = can(user, 'trips:drive');
  const [selected, setSelected] = useState<string | null>(null);
  const [filter, setFilter] = useState<StatusFilter>('All');
  const [coords, setCoords] = useState<Record<string, LatLng>>({});
  const [liveIds, setLiveIds] = useState<Set<string>>(new Set());
  const [resolving, setResolving] = useState(false);
  const [query, setQuery] = useState('');
  const [searchHits, setSearchHits] = useState<GeocodeResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [fitToken, setFitToken] = useState(0);
  const [centerOn, setCenterOn] = useState<(LatLng & { zoom?: number }) | null>(null);
  const [basemapKey, setBasemapKey] = useState(0);
  const [myLocation, setMyLocation] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const [routePoints, setRoutePoints] = useState<LatLng[]>([]);
  const [destCoord, setDestCoord] = useState<(LatLng & { label: string }) | null>(null);
  const [routing, setRouting] = useState(false);

  const filtered = useMemo(() => {
    if (filter === 'All') return vehicles;
    const status = filter.toLowerCase() as ApiVehicle['status'];
    return vehicles.filter((v) => v.status === status);
  }, [vehicles, filter]);

  // Poll fleet data so live GPS from drivers appears without a full-screen refresh
  useEffect(() => {
    const id = setInterval(() => {
      void refreshQuiet();
    }, 10_000);
    return () => clearInterval(id);
  }, [refreshQuiet]);

  // Prefer live GPS; fall back to geocoded place names
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!vehicles.length) {
        setCoords({});
        setLiveIds(new Set());
        return;
      }
      setResolving(true);
      const next: Record<string, LatLng> = {};
      const live = new Set<string>();
      const byPlace = new Map<string, number>();

      for (const v of vehicles) {
        if (
          v.lat != null &&
          v.lng != null &&
          Number.isFinite(v.lat) &&
          Number.isFinite(v.lng) &&
          isLiveLocationFresh(v.locationUpdatedAt)
        ) {
          next[v.id] = { lat: v.lat, lng: v.lng };
          live.add(v.id);
          continue;
        }

        const place = (v.location || v.destination || '').trim();
        const known = place && place !== 'Live tracking' ? lookupKnownLocation(place) : null;
        let point: LatLng | null = known;
        if (!point && place && place !== 'Live tracking') {
          const geo = await geocodePlace(place);
          if (geo) point = { lat: geo.lat, lng: geo.lng };
        }
        // Stale GPS still better than nothing
        if (!point && v.lat != null && v.lng != null) {
          point = { lat: v.lat, lng: v.lng };
        }
        if (!point) {
          const i = vehicles.indexOf(v);
          point = offsetCoord(DEFAULT_REGION, i);
        }
        const key = `${point.lat.toFixed(3)},${point.lng.toFixed(3)}`;
        const n = byPlace.get(key) ?? 0;
        byPlace.set(key, n + 1);
        next[v.id] = n === 0 ? point : offsetCoord(point, n);
      }

      if (!cancelled) {
        setCoords(next);
        setLiveIds(live);
        setResolving(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [vehicles]); // eslint-disable-line react-hooks/exhaustive-deps

  // When a vehicle is selected, draw route: current location → destination
  useEffect(() => {
    let cancelled = false;

    async function loadRoute() {
      if (!selected) {
        setRoutePoints([]);
        setDestCoord(null);
        setRouting(false);
        return;
      }

      const vehicle = vehicles.find((v) => v.id === selected);
      const from = coords[selected];
      const linkedTrip = trips.find(
        (t) =>
          t.vehicleId === selected &&
          (t.status === 'in-transit' || t.status === 'delayed' || t.status === 'scheduled'),
      );
      const destName = (vehicle?.destination || linkedTrip?.destination || '').trim();

      if (!vehicle || !from || !destName || destName === '—' || destName === '-') {
        setRoutePoints([]);
        setDestCoord(null);
        setRouting(false);
        return;
      }

      setRouting(true);
      const geo = await geocodePlace(destName);
      if (cancelled) return;

      if (!geo) {
        setRoutePoints([]);
        setDestCoord(null);
        setRouting(false);
        return;
      }

      const to = { lat: geo.lat, lng: geo.lng };
      setDestCoord({ ...to, label: destName });
      const routed = await fetchDrivingRoute(from, to);
      if (cancelled) return;
      setRoutePoints(routed.points);
      setRouting(false);
      setFitToken((t) => t + 1);
    }

    void loadRoute();
    return () => {
      cancelled = true;
    };
  }, [selected, coords, vehicles, trips]);

  const routes: MapRoute[] = useMemo(() => {
    if (!selected || routePoints.length < 2) return [];
    return [{ id: `route-${selected}`, points: routePoints, color: '#0045DD' }];
  }, [selected, routePoints]);

  const markers: MapMarker[] = useMemo(() => {
    const list = filtered
      .map((v) => {
        const c = coords[v.id];
        if (!c) return null;
        // When a vehicle is selected, keep others but de-emphasize via smaller selection
        return {
          id: v.id,
          lat: c.lat,
          lng: c.lng,
          label: v.name,
          color: pinColor[v.status],
          selected: v.id === selected,
          kind: 'vehicle' as const,
        };
      })
      .filter(Boolean) as MapMarker[];

    if (selected && destCoord) {
      list.push({
        id: '__dest__',
        lat: destCoord.lat,
        lng: destCoord.lng,
        label: destCoord.label,
        color: '#EF4444',
        kind: 'destination',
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
        selected: true,
        kind: 'user',
      });
    }
    return list;
  }, [filtered, coords, selected, myLocation, destCoord]);

  const goToMyLocation = useCallback(async () => {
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
    setSelected(null);
  }, [locating]);

  const active = filtered.find((v) => v.id === selected) ?? null;
  const activeDriver = active?.driverId ? getDriver(active.driverId) : undefined;
  const activeTrip = active
    ? trips.find(
        (t) =>
          t.vehicleId === active.id &&
          (t.status === 'in-transit' || t.status === 'delayed' || t.status === 'scheduled'),
      )
    : undefined;
  const activeDestination = active?.destination || activeTrip?.destination || '';

  const onSearch = useCallback(async (text: string) => {
    setQuery(text);
    if (text.trim().length < 2) {
      setSearchHits([]);
      return;
    }
    // Local vehicle match first
    const local = vehicles.filter(
      (v) =>
        v.name.toLowerCase().includes(text.toLowerCase()) ||
        v.plate.toLowerCase().includes(text.toLowerCase()) ||
        v.location.toLowerCase().includes(text.toLowerCase()),
    );
    if (local.length) {
      setSearchHits(
        local.slice(0, 5).map((v) => ({
          lat: coords[v.id]?.lat ?? DEFAULT_REGION.lat,
          lng: coords[v.id]?.lng ?? DEFAULT_REGION.lng,
          displayName: `${v.name} · ${v.plate} · ${v.location}`,
        })),
      );
      return;
    }
    setSearching(true);
    const hits = await searchPlaces(text, 5);
    setSearchHits(hits);
    setSearching(false);
  }, [vehicles, coords]);

  const pickSearchHit = (hit: GeocodeResult, index: number) => {
    // If it matches a vehicle name in displayName, select that vehicle
    const match = vehicles.find((v) => hit.displayName.startsWith(v.name));
    if (match) {
      setSelected(match.id);
      const c = coords[match.id];
      if (c) setCenterOn({ ...c, zoom: 12 });
    } else {
      setCenterOn({ lat: hit.lat, lng: hit.lng, zoom: 12 });
    }
    setSearchHits([]);
    setQuery(hit.displayName.split(',')[0] ?? hit.displayName);
    void index;
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.muted }]}>
      {loading && vehicles.length === 0 ? (
        <View style={[StyleSheet.absoluteFillObject, { backgroundColor: colors.background, paddingTop: 8 }]}>
          <ScreenSkeleton variant="map" />
        </View>
      ) : (
        <>
      <OsmMap
        key={basemapKey}
        markers={markers}
        routes={routes}
        selectedId={selected}
        dark={theme === 'dark'}
        onMarkerPress={(id) => {
          if (id === '__dest__' || id === '__me__') return;
          setSelected(id);
        }}
        fitToken={fitToken}
        centerOn={centerOn}
        style={StyleSheet.absoluteFillObject}
      />

      {(resolving || routing) && (
        <View style={[styles.loadingBadge, { backgroundColor: `${colors.card}F0`, borderColor: colors.border }]}>
          <SkeletonBone width={18} height={18} radius={9} />
          <Text style={[styles.loadingText, { color: colors.foreground }]}>
            {routing ? 'Loading route…' : 'Updating map…'}
          </Text>
        </View>
      )}

      {/* Top controls */}
      <View style={styles.topControls}>
        <View style={[styles.searchBar, { backgroundColor: `${colors.card}F2`, borderColor: colors.border }]}>
          <Search size={16} color={colors['muted-foreground']} />
          <TextInput
            placeholder="Search vehicles or places (OSM)"
            placeholderTextColor={colors['muted-foreground']}
            value={query}
            onChangeText={onSearch}
            style={[styles.searchInput, { color: colors.foreground }]}
            autoCorrect={false}
            returnKeyType="search"
          />
          {!!query && (
            <TouchableOpacity
              onPress={() => {
                setQuery('');
                setSearchHits([]);
              }}
              accessibilityLabel="Clear search"
            >
              <X size={14} color={colors['muted-foreground']} />
            </TouchableOpacity>
          )}
        </View>

        {searchHits.length > 0 && (
          <View style={[styles.searchResults, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {searching && (
              <Text style={[styles.searchHint, { color: colors['muted-foreground'] }]}>Searching…</Text>
            )}
            {searchHits.map((hit, i) => (
              <TouchableOpacity
                key={`${hit.lat}-${hit.lng}-${i}`}
                style={styles.searchHit}
                onPress={() => pickSearchHit(hit, i)}
              >
                <Text style={[styles.searchHitText, { color: colors.foreground }]} numberOfLines={2}>
                  {hit.displayName}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={styles.filterButtons}>
          {(['All', 'Moving', 'Idle', 'Maintenance'] as const).map((f) => (
            <TouchableOpacity
              key={f}
              onPress={() => setFilter(f)}
              style={[
                styles.filterButton,
                f === filter
                  ? { backgroundColor: colors.foreground }
                  : { backgroundColor: `${colors.card}F2`, borderColor: colors.border },
              ]}
            >
              <Text
                style={[
                  styles.filterButtonText,
                  f === filter ? { color: colors.background } : { color: colors['muted-foreground'] },
                ]}
              >
                {f}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Map action buttons */}
      <View style={styles.mapActions}>
        <TouchableOpacity
          style={[styles.mapActionButton, { backgroundColor: `${colors.card}F2`, borderColor: colors.border }]}
          onPress={() => {
            setBasemapKey((k) => k + 1);
            setFitToken((t) => t + 1);
          }}
          accessibilityLabel="Reload map tiles"
        >
          <Layers size={16} color={colors.foreground} />
        </TouchableOpacity>
        {/* Live GPS sharing is driver-only; locate button is also driver-only to avoid confusion */}
        {isDriver ? (
          <TouchableOpacity
            style={[styles.mapActionButton, { backgroundColor: `${colors.card}F2`, borderColor: colors.border }]}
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
        ) : null}
      </View>

      <Text
        style={[
          styles.attribution,
          { color: colors['muted-foreground'], bottom: active ? 200 : 10 },
        ]}
      >
        © OpenStreetMap
      </Text>

      {/* Selected vehicle sheet */}
      {active && (
        <View style={styles.vehicleSheet}>
          <View style={[styles.sheetContent, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.sheetHeader}>
              <View style={styles.sheetVehicleInfo}>
                <View style={[styles.sheetVehicleIcon, { backgroundColor: colors.muted }]}>
                  <Truck size={20} color={colors['muted-foreground']} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.sheetVehicleNameRow}>
                    <Text style={[styles.sheetVehicleName, { color: colors.foreground }]}>{active.name}</Text>
                    <StatusBadge status={active.status} />
                  </View>
                  <Text style={[styles.sheetVehicleDetails, { color: colors['muted-foreground'] }]}>
                    {activeDriver?.name ?? 'Unassigned'} · {active.plate}
                    {liveIds.has(active.id) ? ' · Live' : ''}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => {
                setSelected(null);
                setRoutePoints([]);
                setDestCoord(null);
              }}
                style={styles.closeButton}
                accessibilityLabel="Close"
              >
                <X size={16} color={colors['muted-foreground']} />
              </TouchableOpacity>
            </View>

            <View style={[styles.sheetMetrics, { backgroundColor: `${colors.muted}60` }]}>
              <View style={styles.metric}>
                <Text style={[styles.metricValue, { color: colors.foreground }]}>{active.speed}</Text>
                <Text style={[styles.metricLabel, { color: colors['muted-foreground'] }]}>mph</Text>
              </View>
              <View style={[styles.metricDivider, { borderColor: colors.border }]} />
              <View style={styles.metric}>
                <Text style={[styles.metricValue, { color: colors.foreground }]}>{active.etaMinutes}m</Text>
                <Text style={[styles.metricLabel, { color: colors['muted-foreground'] }]}>ETA</Text>
              </View>
              <View style={[styles.metricDivider, { borderColor: colors.border }]} />
              <View style={styles.metric}>
                <Text style={[styles.metricValue, { color: colors.foreground }]}>{active.fuel}%</Text>
                <Text style={[styles.metricLabel, { color: colors['muted-foreground'] }]}>fuel</Text>
              </View>
            </View>

            <Text style={[styles.sheetRoute, { color: colors['muted-foreground'] }]}>
              <Text style={{ color: colors.foreground }}>
                {liveIds.has(active.id) ? 'Driver (live)' : active.location || 'Current'}
              </Text>
              {' → '}
              {activeDestination || 'No destination'}
            </Text>
            {routing ? (
              <Text style={[styles.sheetRouteHint, { color: colors['muted-foreground'] }]}>
                Drawing route to destination…
              </Text>
            ) : routePoints.length > 1 ? (
              <Text style={[styles.sheetRouteHint, { color: colors.primary }]}>
                Route shown on map
              </Text>
            ) : null}

            <TouchableOpacity
              onPress={() => nav.openVehicle(active.id)}
              style={[styles.sheetButton, { backgroundColor: colors.primary }]}
            >
              <Text style={[styles.sheetButtonText, { color: colors['primary-foreground'] }]}>
                View vehicle details
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {!loading && !vehicles.length && (
        <View style={[styles.empty, { backgroundColor: `${colors.card}EE` }]}>
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No vehicles to show</Text>
          <Text style={[styles.emptyBody, { color: colors['muted-foreground'] }]}>
            Fleet vehicles from your company will appear on the OpenStreetMap once loaded.
          </Text>
        </View>
      )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, position: 'relative' },
  loadingBadge: {
    position: 'absolute',
    top: 140,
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
  topControls: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    zIndex: 20,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 13, padding: 0 },
  searchResults: {
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  searchHint: { fontSize: 11, padding: 10 },
  searchHit: { paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#E2E8F0' },
  searchHitText: { fontSize: 12 },
  filterButtons: { flexDirection: 'row', gap: 8, marginTop: 12 },
  filterButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterButtonText: { fontSize: 11, fontWeight: '500' },
  mapActions: {
    position: 'absolute',
    right: 16,
    top: 128,
    zIndex: 20,
    gap: 8,
  },
  mapActionButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attribution: {
    position: 'absolute',
    left: 10,
    bottom: 8,
    zIndex: 15,
    fontSize: 9,
  },
  vehicleSheet: {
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
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  sheetVehicleInfo: { flexDirection: 'row', gap: 12, flex: 1 },
  sheetVehicleIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetVehicleNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  sheetVehicleName: { fontSize: 13, fontWeight: '600' },
  sheetVehicleDetails: { fontSize: 11, marginTop: 2 },
  closeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetMetrics: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
  },
  metric: { flex: 1, alignItems: 'center' },
  metricValue: { fontSize: 13, fontWeight: '600' },
  metricLabel: { fontSize: 10, marginTop: 2 },
  metricDivider: { width: 1, borderRightWidth: 1 },
  sheetRoute: { fontSize: 11, marginTop: 12 },
  sheetRouteHint: { fontSize: 11, marginTop: 6, fontWeight: '600' },
  sheetButton: {
    marginTop: 12,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  sheetButtonText: { fontSize: 13, fontWeight: '600' },
  empty: {
    position: 'absolute',
    left: 24,
    right: 24,
    top: '40%',
    zIndex: 25,
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
  },
  emptyTitle: { fontSize: 15, fontWeight: '600' },
  emptyBody: { fontSize: 12, textAlign: 'center', marginTop: 6 },
});
