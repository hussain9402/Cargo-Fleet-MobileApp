import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Layers, Locate, Search, Truck, X } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { useFleetData } from '../context/FleetDataContext';
import { OsmMap, type MapMarker } from '../components/OsmMap';
import { StatusBadge } from '../components/primitives';
import {
  DEFAULT_REGION,
  geocodePlace,
  lookupKnownLocation,
  offsetCoord,
  searchPlaces,
  type GeocodeResult,
  type LatLng,
} from '../services/osmService';
import type { ApiVehicle } from '../services/fleetService';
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
  const { vehicles, loading, getDriver } = useFleetData();
  const [selected, setSelected] = useState<string | null>(null);
  const [filter, setFilter] = useState<StatusFilter>('All');
  const [coords, setCoords] = useState<Record<string, LatLng>>({});
  const [resolving, setResolving] = useState(false);
  const [query, setQuery] = useState('');
  const [searchHits, setSearchHits] = useState<GeocodeResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [fitToken, setFitToken] = useState(0);
  const [centerOn, setCenterOn] = useState<(LatLng & { zoom?: number }) | null>(null);
  const [basemapKey, setBasemapKey] = useState(0);

  const filtered = useMemo(() => {
    if (filter === 'All') return vehicles;
    const status = filter.toLowerCase() as ApiVehicle['status'];
    return vehicles.filter((v) => v.status === status);
  }, [vehicles, filter]);

  // Resolve vehicle location strings → lat/lng via OSM (known list + Nominatim)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!vehicles.length) {
        setCoords({});
        return;
      }
      setResolving(true);
      const next: Record<string, LatLng> = {};
      const byPlace = new Map<string, number>();

      for (const v of vehicles) {
        const place = (v.location || v.destination || '').trim();
        const known = place ? lookupKnownLocation(place) : null;
        let point: LatLng | null = known;
        if (!point && place) {
          const geo = await geocodePlace(place);
          if (geo) point = { lat: geo.lat, lng: geo.lng };
        }
        if (!point) {
          // Deterministic fallback around the default corridor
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
        setResolving(false);
        setFitToken((t) => t + 1);
        if (!selected && vehicles[0]) setSelected(vehicles[0].id);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [vehicles]); // eslint-disable-line react-hooks/exhaustive-deps

  const markers: MapMarker[] = useMemo(
    () =>
      filtered
        .map((v) => {
          const c = coords[v.id];
          if (!c) return null;
          return {
            id: v.id,
            lat: c.lat,
            lng: c.lng,
            label: v.name,
            color: pinColor[v.status],
            selected: v.id === selected,
          };
        })
        .filter(Boolean) as MapMarker[],
    [filtered, coords, selected],
  );

  const active = filtered.find((v) => v.id === selected) ?? null;
  const activeDriver = active?.driverId ? getDriver(active.driverId) : undefined;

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
      <OsmMap
        key={basemapKey}
        markers={markers}
        selectedId={selected}
        dark={theme === 'dark'}
        onMarkerPress={setSelected}
        fitToken={fitToken}
        centerOn={centerOn}
        style={StyleSheet.absoluteFillObject}
      />

      {(loading || resolving) && (
        <View style={[styles.loadingBadge, { backgroundColor: `${colors.card}F0`, borderColor: colors.border }]}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.foreground }]}>
            Loading OpenStreetMap…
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
        <TouchableOpacity
          style={[styles.mapActionButton, { backgroundColor: `${colors.card}F2`, borderColor: colors.border }]}
          onPress={() => setFitToken((t) => t + 1)}
          accessibilityLabel="Fit all vehicles"
        >
          <Locate size={16} color={colors.foreground} />
        </TouchableOpacity>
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
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setSelected(null)}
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
              <Text style={{ color: colors.foreground }}>{active.location || '—'}</Text>
              {' → '}
              {active.destination || '—'}
            </Text>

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
