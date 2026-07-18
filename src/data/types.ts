export type VehicleStatus = 'moving' | 'idle' | 'maintenance' | 'offline';
export type AlertSeverity = 'critical' | 'warning' | 'info';

export type Vehicle = {
  id: string;
  name: string;
  plate: string;
  model: string;
  status: VehicleStatus;
  driverId: string;
  speed: number;
  location: string;
  destination: string;
  etaMinutes: number;
  fuel: number;
  odometer: number;
  health: number;
  x: number;
  y: number;
  nextService: string;
};

export type Driver = {
  id: string;
  name: string;
  initials: string;
  vehicleId: string;
  status: 'on-trip' | 'resting' | 'off-duty';
  safetyScore: number;
  phone: string;
  hoursThisWeek: number;
  hoursRemaining: number;
  trips: number;
  onTimeRate: number;
  joined: string;
};

export type Trip = {
  id: string;
  ref: string;
  vehicleId: string;
  driverId: string;
  origin: string;
  destination: string;
  status: 'in-transit' | 'scheduled' | 'completed' | 'delayed';
  progress: number;
  departAt: string;
  arriveAt: string;
  distance: number;
  cargo: string;
};

export type Alert = {
  id: string;
  severity: AlertSeverity;
  title: string;
  detail: string;
  vehicleId?: string;
  time: string;
  category: 'maintenance' | 'route' | 'safety' | 'fuel';
};
