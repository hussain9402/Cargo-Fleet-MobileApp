import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from 'react';
import { useAuth } from './AuthContext';
import {
  fetchDashboard,
  fetchDrivers,
  fetchTrips,
  fetchVehicles,
  updateTripStatus as apiUpdateTripStatus,
  updateVehicleStatus as apiUpdateVehicleStatus,
  type ApiDriver,
  type ApiTrip,
  type ApiVehicle,
  type DashboardSummary,
} from '../services/fleetService';
import { devWarn } from '../utils/devLog';

interface FleetDataContextType {
  loading: boolean;
  error: string | null;
  offline: boolean;
  summary: DashboardSummary | null;
  vehicles: ApiVehicle[];
  drivers: ApiDriver[];
  trips: ApiTrip[];
  refresh: () => Promise<void>;
  setTripStatus: (id: string, status: ApiTrip['status'], progress?: number) => Promise<void>;
  setVehicleStatus: (id: string, status: ApiVehicle['status']) => Promise<void>;
  getVehicle: (id: string | null) => ApiVehicle | undefined;
  getDriver: (id: string | null) => ApiDriver | undefined;
}

const FleetDataContext = createContext<FleetDataContextType | undefined>(undefined);

export function FleetDataProvider({ children }: { children: ReactNode }) {
  const { accessToken } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [vehicles, setVehicles] = useState<ApiVehicle[]>([]);
  const [drivers, setDrivers] = useState<ApiDriver[]>([]);
  const [trips, setTrips] = useState<ApiTrip[]>([]);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const [dash, veh, drv, trp] = await Promise.all([
        fetchDashboard(accessToken).then((d) => d.summary).catch(() => null),
        fetchVehicles(accessToken).catch(() => [] as ApiVehicle[]),
        fetchDrivers(accessToken).catch(() => [] as ApiDriver[]),
        fetchTrips(accessToken).catch(() => [] as ApiTrip[]),
      ]);
      setSummary(dash);
      setVehicles(veh);
      setDrivers(drv);
      setTrips(trp);
      setOffline(false);
    } catch (err) {
      devWarn('Fleet data load failed', err);
      setError('Unable to load fleet data');
      setOffline(true);
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    load();
  }, [load]);

  const setTripStatus = useCallback(
    async (id: string, status: ApiTrip['status'], progress?: number) => {
      if (!accessToken) return;
      const updated = await apiUpdateTripStatus(accessToken, id, status, progress);
      setTrips((prev) => prev.map((t) => (t.id === id ? updated : t)));
    },
    [accessToken],
  );

  const setVehicleStatus = useCallback(
    async (id: string, status: ApiVehicle['status']) => {
      if (!accessToken) return;
      const updated = await apiUpdateVehicleStatus(accessToken, id, status);
      setVehicles((prev) => prev.map((v) => (v.id === id ? updated : v)));
    },
    [accessToken],
  );

  const getVehicle = useCallback(
    (id: string | null) => (id ? vehicles.find((v) => v.id === id) : undefined),
    [vehicles],
  );
  const getDriver = useCallback(
    (id: string | null) => (id ? drivers.find((d) => d.id === id) : undefined),
    [drivers],
  );

  const value = useMemo(
    () => ({
      loading,
      error,
      offline,
      summary,
      vehicles,
      drivers,
      trips,
      refresh: load,
      setTripStatus,
      setVehicleStatus,
      getVehicle,
      getDriver,
    }),
    [loading, error, offline, summary, vehicles, drivers, trips, load, setTripStatus, setVehicleStatus, getVehicle, getDriver],
  );

  return <FleetDataContext.Provider value={value}>{children}</FleetDataContext.Provider>;
}

export function useFleetData() {
  const context = useContext(FleetDataContext);
  if (!context) {
    throw new Error('useFleetData must be used within FleetDataProvider');
  }
  return context;
}
