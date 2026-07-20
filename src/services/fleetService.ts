import { API_ENDPOINTS } from '../config/env';
import { ApiError } from '../types/auth';
import { devLog } from '../utils/devLog';

export type ApiVehicle = {
  id: string;
  name: string;
  plate: string;
  model: string;
  status: 'moving' | 'idle' | 'maintenance' | 'offline';
  driverId: string | null;
  speed: number;
  location: string;
  destination: string;
  etaMinutes: number;
  fuel: number;
  odometer: number;
  health: number;
  nextService: string;
};

export type ApiDriver = {
  id: string;
  name: string;
  initials: string;
  vehicleId: string | null;
  userId?: string | null;
  status: 'on-trip' | 'resting' | 'off-duty';
  safetyScore: number;
  phone: string;
  hoursThisWeek: number;
  hoursRemaining: number;
  trips: number;
  onTimeRate: number;
  joined: string;
};

export type ApiTrip = {
  id: string;
  ref: string;
  vehicleId: string | null;
  driverId: string | null;
  customerUserId?: string | null;
  origin: string;
  destination: string;
  status: 'in-transit' | 'scheduled' | 'completed' | 'delayed';
  progress: number;
  departAt: string;
  arriveAt: string;
  distance: number;
  cargo: string;
};

export type DashboardSummary = {
  vehicles: { total: number; moving: number; idle: number; maintenance: number };
  drivers: { total: number; onTrip: number; resting: number; offDuty: number };
  trips: { total: number; inTransit: number; scheduled: number; delayed: number; completed: number };
  fleetHealth: number;
};

export type Company = { id: string; name: string; status: 'active' | 'suspended' };

async function authedFetch<T>(url: string, accessToken: string, options: RequestInit = {}): Promise<T> {
  devLog(`${options.method ?? 'GET'} ${url}`);
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      ...(options.headers as Record<string, string> | undefined),
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError((data as { error?: string }).error ?? 'Request failed', response.status);
  }
  return data as T;
}

export async function fetchDashboard(accessToken: string) {
  return authedFetch<{ summary: DashboardSummary | null }>(API_ENDPOINTS.dashboard, accessToken);
}

export async function fetchVehicles(accessToken: string) {
  const data = await authedFetch<{ vehicles: ApiVehicle[] }>(API_ENDPOINTS.vehicles, accessToken);
  return data.vehicles;
}

export async function fetchDrivers(accessToken: string) {
  const data = await authedFetch<{ drivers: ApiDriver[] }>(API_ENDPOINTS.drivers, accessToken);
  return data.drivers;
}

export async function fetchTrips(accessToken: string) {
  const data = await authedFetch<{ trips: ApiTrip[] }>(API_ENDPOINTS.trips, accessToken);
  return data.trips;
}

export async function updateTripStatus(
  accessToken: string,
  id: string,
  status: ApiTrip['status'],
  progress?: number,
) {
  const data = await authedFetch<{ trip: ApiTrip }>(`${API_ENDPOINTS.trips}/${id}`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify({ status, progress }),
  });
  return data.trip;
}

export async function updateVehicleStatus(accessToken: string, id: string, status: ApiVehicle['status']) {
  const data = await authedFetch<{ vehicle: ApiVehicle }>(`${API_ENDPOINTS.vehicles}/${id}`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
  return data.vehicle;
}

export async function fetchCompanies(accessToken: string) {
  const data = await authedFetch<{ companies: Company[] }>(API_ENDPOINTS.companies, accessToken);
  return data.companies;
}
