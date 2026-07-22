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
  createTrip as apiCreateTrip,
  createVehicle as apiCreateVehicle,
  deleteTrip as apiDeleteTrip,
  fetchDashboard,
  fetchDrivers,
  fetchTrips,
  fetchVehicles,
  updateTrip as apiUpdateTrip,
  updateTripStatus as apiUpdateTripStatus,
  updateVehicleStatus as apiUpdateVehicleStatus,
  type ApiDriver,
  type ApiTrip,
  type ApiVehicle,
  type DashboardSummary,
  type TripWriteInput,
  type VehicleWriteInput,
} from '../services/fleetService';
import { devWarn } from '../utils/devLog';
import { getApiErrorMessage, isSessionAuthError } from '../utils/apiError';
import { showErrorSnackbar, showSuccessSnackbar } from '../components/Snackbar';

function notifyFleetError(err: unknown, fallback: string) {
  // Session expiry already shows its own snackbar via AuthContext.
  if (isSessionAuthError(err)) return;
  showErrorSnackbar(getApiErrorMessage(err, fallback));
}

interface FleetDataContextType {
  loading: boolean;
  error: string | null;
  offline: boolean;
  summary: DashboardSummary | null;
  vehicles: ApiVehicle[];
  drivers: ApiDriver[];
  trips: ApiTrip[];
  refresh: () => Promise<void>;
  createTrip: (input: TripWriteInput) => Promise<ApiTrip>;
  createVehicle: (input: VehicleWriteInput) => Promise<ApiVehicle>;
  updateTrip: (id: string, input: TripWriteInput) => Promise<ApiTrip>;
  deleteTrip: (id: string) => Promise<void>;
  setTripStatus: (id: string, status: ApiTrip['status'], progress?: number) => Promise<void>;
  setVehicleStatus: (id: string, status: ApiVehicle['status']) => Promise<void>;
  getVehicle: (id: string | null) => ApiVehicle | undefined;
  getDriver: (id: string | null) => ApiDriver | undefined;
  patchVehicle: (vehicle: ApiVehicle) => void;
  /** Quiet refresh (no loading spinner) — used for live map polling. */
  refreshQuiet: () => Promise<void>;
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

  const load = useCallback(async (opts?: { silent?: boolean }) => {
    if (!accessToken) return;
    if (!opts?.silent) setLoading(true);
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
      setError(getApiErrorMessage(err, 'Unable to load fleet data'));
      setOffline(true);
      notifyFleetError(err, 'Unable to load fleet data');
    } finally {
      if (!opts?.silent) setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    void load();
  }, [load]);

  const refresh = useCallback(() => load({ silent: true }), [load]);

  const refreshQuiet = useCallback(async () => {
    if (!accessToken) return;
    try {
      const [veh, trp] = await Promise.all([
        fetchVehicles(accessToken).catch(() => null),
        fetchTrips(accessToken).catch(() => null),
      ]);
      if (veh) setVehicles(veh);
      if (trp) setTrips(trp);
      setOffline(false);
    } catch (err) {
      devWarn('Quiet fleet refresh failed', err);
    }
  }, [accessToken]);

  const patchVehicle = useCallback((vehicle: ApiVehicle) => {
    setVehicles((prev) => {
      const idx = prev.findIndex((v) => v.id === vehicle.id);
      if (idx === -1) return [vehicle, ...prev];
      const next = [...prev];
      next[idx] = vehicle;
      return next;
    });
  }, []);

  const createTrip = useCallback(
    async (input: TripWriteInput) => {
      if (!accessToken) throw new Error('Not signed in');
      try {
        const trip = await apiCreateTrip(accessToken, input);
        setTrips((prev) => [trip, ...prev]);
        showSuccessSnackbar(`Trip ${trip.ref} created`);
        return trip;
      } catch (err) {
        devWarn('Trip create failed', err);
        notifyFleetError(err, 'Unable to create trip');
        throw err;
      }
    },
    [accessToken],
  );

  const createVehicle = useCallback(
    async (input: VehicleWriteInput) => {
      if (!accessToken) throw new Error('Not signed in');
      try {
        const vehicle = await apiCreateVehicle(accessToken, input);
        setVehicles((prev) => [vehicle, ...prev]);
        showSuccessSnackbar(`${vehicle.name} added`);
        return vehicle;
      } catch (err) {
        devWarn('Vehicle create failed', err);
        notifyFleetError(err, 'Unable to add vehicle');
        throw err;
      }
    },
    [accessToken],
  );

  const updateTrip = useCallback(
    async (id: string, input: TripWriteInput) => {
      if (!accessToken) throw new Error('Not signed in');
      try {
        const trip = await apiUpdateTrip(accessToken, id, input);
        setTrips((prev) => prev.map((t) => (t.id === id ? trip : t)));
        showSuccessSnackbar(`Trip ${trip.ref} updated`);
        return trip;
      } catch (err) {
        devWarn('Trip edit failed', err);
        notifyFleetError(err, 'Unable to update trip');
        throw err;
      }
    },
    [accessToken],
  );

  const deleteTrip = useCallback(
    async (id: string) => {
      if (!accessToken) throw new Error('Not signed in');
      try {
        await apiDeleteTrip(accessToken, id);
        setTrips((prev) => prev.filter((t) => t.id !== id));
        showSuccessSnackbar('Trip deleted');
      } catch (err) {
        devWarn('Trip delete failed', err);
        notifyFleetError(err, 'Unable to delete trip');
        throw err;
      }
    },
    [accessToken],
  );

  const setTripStatus = useCallback(
    async (id: string, status: ApiTrip['status'], progress?: number) => {
      if (!accessToken) return;
      try {
        const updated = await apiUpdateTripStatus(accessToken, id, status, progress);
        setTrips((prev) => prev.map((t) => (t.id === id ? updated : t)));
      } catch (err) {
        devWarn('Trip update failed', err);
        notifyFleetError(err, 'Unable to update trip');
        throw err;
      }
    },
    [accessToken],
  );

  const setVehicleStatus = useCallback(
    async (id: string, status: ApiVehicle['status']) => {
      if (!accessToken) return;
      try {
        const updated = await apiUpdateVehicleStatus(accessToken, id, status);
        setVehicles((prev) => prev.map((v) => (v.id === id ? updated : v)));
      } catch (err) {
        devWarn('Vehicle update failed', err);
        notifyFleetError(err, 'Unable to update vehicle');
        throw err;
      }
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
      refresh,
      createTrip,
      createVehicle,
      updateTrip,
      deleteTrip,
      setTripStatus,
      setVehicleStatus,
      getVehicle,
      getDriver,
      patchVehicle,
      refreshQuiet,
    }),
    [
      loading,
      error,
      offline,
      summary,
      vehicles,
      drivers,
      trips,
      refresh,
      createTrip,
      createVehicle,
      updateTrip,
      deleteTrip,
      setTripStatus,
      setVehicleStatus,
      getVehicle,
      getDriver,
      patchVehicle,
      refreshQuiet,
    ],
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
