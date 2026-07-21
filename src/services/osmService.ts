/**
 * Free OpenStreetMap helpers.
 * - Tiles: https://www.openstreetmap.org (© OpenStreetMap contributors)
 * - Geocoding: Nominatim (https://nominatim.openstreetmap.org) — 1 req/sec, identify the app
 */

export type LatLng = { lat: number; lng: number };

export type GeocodeResult = LatLng & {
  displayName: string;
  boundingBox?: [number, number, number, number];
};

/** OSM raster tiles — free, attribution required */
export const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const OSM_ATTRIBUTION = '© OpenStreetMap contributors';

/** Default center: Northern California fleet corridor */
export const DEFAULT_REGION: LatLng & { zoom: number } = {
  lat: 37.8,
  lng: -121.5,
  zoom: 8,
};

/**
 * Stable coords for demo / seeded locations so we don't hit Nominatim on every open.
 * Keys are lowercased location strings (partial match supported).
 */
const KNOWN_LOCATIONS: Array<{ match: string; coord: LatLng }> = [
  { match: 'sacramento', coord: { lat: 38.5816, lng: -121.4944 } },
  { match: 'san jose', coord: { lat: 37.3382, lng: -121.8863 } },
  { match: 'stockton', coord: { lat: 37.9577, lng: -121.2908 } },
  { match: 'modesto', coord: { lat: 37.6391, lng: -120.9969 } },
  { match: 'oakland', coord: { lat: 37.8044, lng: -122.2712 } },
  { match: 'fresno', coord: { lat: 36.7378, lng: -119.7871 } },
  { match: 'reno', coord: { lat: 39.5296, lng: -119.8138 } },
  { match: 'bakersfield', coord: { lat: 35.3733, lng: -119.0187 } },
  { match: 'los angeles', coord: { lat: 34.0522, lng: -118.2437 } },
  { match: 'chicago', coord: { lat: 41.8781, lng: -87.6298 } },
  { match: 'dallas', coord: { lat: 32.7767, lng: -96.797 } },
  { match: 'houston', coord: { lat: 29.7604, lng: -95.3698 } },
  { match: 'phoenix', coord: { lat: 33.4484, lng: -112.074 } },
  { match: 'denver', coord: { lat: 39.7392, lng: -104.9903 } },
  { match: 'seattle', coord: { lat: 47.6062, lng: -122.3321 } },
  { match: 'depot', coord: { lat: 37.8044, lng: -122.2712 } },
  { match: 'bay 3', coord: { lat: 37.7955, lng: -122.283 } },
];

const geocodeCache = new Map<string, GeocodeResult | null>();
let lastNominatimAt = 0;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function lookupKnownLocation(query: string): LatLng | null {
  const q = query.trim().toLowerCase();
  if (!q || q === '—' || q === '-') return null;
  for (const entry of KNOWN_LOCATIONS) {
    if (q.includes(entry.match)) return entry.coord;
  }
  return null;
}

/** Spread vehicles that share the same place so pins don't stack. */
export function offsetCoord(base: LatLng, index: number): LatLng {
  const angle = (index * 137.5 * Math.PI) / 180;
  const radius = 0.012 * (1 + (index % 3));
  return {
    lat: base.lat + Math.cos(angle) * radius,
    lng: base.lng + Math.sin(angle) * radius,
  };
}

/**
 * Resolve a place name to coordinates.
 * Tries local known list first, then Nominatim (free OSM geocoder).
 */
export async function geocodePlace(query: string): Promise<GeocodeResult | null> {
  const key = query.trim().toLowerCase();
  if (!key || key === '—' || key === '-') return null;

  if (geocodeCache.has(key)) {
    return geocodeCache.get(key) ?? null;
  }

  const known = lookupKnownLocation(key);
  if (known) {
    const result: GeocodeResult = { ...known, displayName: query };
    geocodeCache.set(key, result);
    return result;
  }

  const wait = Math.max(0, 1100 - (Date.now() - lastNominatimAt));
  if (wait) await sleep(wait);
  lastNominatimAt = Date.now();

  try {
    const url =
      `https://nominatim.openstreetmap.org/search?` +
      `format=json&limit=1&q=${encodeURIComponent(query)}`;
    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        // Nominatim usage policy requires a valid identifying User-Agent
        'User-Agent': 'CargoFleetMobile/1.0 (fleet tracking; contact@cargo.io)',
      },
    });
    if (!response.ok) {
      geocodeCache.set(key, null);
      return null;
    }
    const data = (await response.json()) as Array<{
      lat: string;
      lon: string;
      display_name: string;
      boundingbox?: [string, string, string, string];
    }>;
    if (!data.length) {
      geocodeCache.set(key, null);
      return null;
    }
    const hit = data[0];
    const result: GeocodeResult = {
      lat: Number(hit.lat),
      lng: Number(hit.lon),
      displayName: hit.display_name,
      boundingBox: hit.boundingbox
        ? [
            Number(hit.boundingbox[0]),
            Number(hit.boundingbox[1]),
            Number(hit.boundingbox[2]),
            Number(hit.boundingbox[3]),
          ]
        : undefined,
    };
    geocodeCache.set(key, result);
    return result;
  } catch {
    geocodeCache.set(key, null);
    return null;
  }
}

export async function searchPlaces(query: string, limit = 5): Promise<GeocodeResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const wait = Math.max(0, 1100 - (Date.now() - lastNominatimAt));
  if (wait) await sleep(wait);
  lastNominatimAt = Date.now();

  try {
    const url =
      `https://nominatim.openstreetmap.org/search?` +
      `format=json&limit=${limit}&q=${encodeURIComponent(q)}`;
    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'CargoFleetMobile/1.0 (fleet tracking; contact@cargo.io)',
      },
    });
    if (!response.ok) return [];
    const data = (await response.json()) as Array<{
      lat: string;
      lon: string;
      display_name: string;
    }>;
    return data.map((hit) => ({
      lat: Number(hit.lat),
      lng: Number(hit.lon),
      displayName: hit.display_name,
    }));
  } catch {
    return [];
  }
}

export type RouteResult = {
  points: LatLng[];
  distanceMeters: number;
  durationSeconds: number;
};

/**
 * Driving route between two points via the public OSRM demo server (OSM-based).
 * Falls back to a straight line if routing fails.
 */
export async function fetchDrivingRoute(from: LatLng, to: LatLng): Promise<RouteResult> {
  try {
    const url =
      `https://router.project-osrm.org/route/v1/driving/` +
      `${from.lng},${from.lat};${to.lng},${to.lat}` +
      `?overview=full&geometries=geojson`;
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw new Error('route failed');
    const data = (await response.json()) as {
      code?: string;
      routes?: Array<{
        distance: number;
        duration: number;
        geometry: { coordinates: [number, number][] };
      }>;
    };
    const route = data.routes?.[0];
    if (!route?.geometry?.coordinates?.length) throw new Error('empty route');
    return {
      points: route.geometry.coordinates.map(([lng, lat]) => ({ lat, lng })),
      distanceMeters: route.distance,
      durationSeconds: route.duration,
    };
  } catch {
    return {
      points: [from, to],
      distanceMeters: 0,
      durationSeconds: 0,
    };
  }
}

/** Point along a polyline at a 0–100 progress percentage. */
export function pointAlongRoute(points: LatLng[], progressPct: number): LatLng | null {
  if (!points.length) return null;
  if (points.length === 1) return points[0];
  const t = Math.max(0, Math.min(100, progressPct)) / 100;
  if (t <= 0) return points[0];
  if (t >= 1) return points[points.length - 1];

  let total = 0;
  const segs: number[] = [];
  for (let i = 1; i < points.length; i++) {
    const d = Math.hypot(points[i].lat - points[i - 1].lat, points[i].lng - points[i - 1].lng);
    segs.push(d);
    total += d;
  }
  if (total <= 0) return points[0];

  let remain = total * t;
  for (let i = 0; i < segs.length; i++) {
    if (remain <= segs[i] || i === segs.length - 1) {
      const ratio = segs[i] === 0 ? 0 : remain / segs[i];
      return {
        lat: points[i].lat + (points[i + 1].lat - points[i].lat) * ratio,
        lng: points[i].lng + (points[i + 1].lng - points[i].lng) * ratio,
      };
    }
    remain -= segs[i];
  }
  return points[points.length - 1];
}
