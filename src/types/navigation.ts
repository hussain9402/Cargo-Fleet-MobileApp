export type Tab =
  | 'home'
  | 'trips'
  | 'map'
  | 'vehicles'
  | 'drivers'
  | 'maintenance'
  | 'finance'
  | 'reports'
  | 'support'
  | 'shipments'
  | 'ai'
  | 'admin'
  | 'profile';

export type Nav = {
  goTab: (t: Tab) => void;
  openVehicle: (id: string) => void;
  openDriver: (id: string) => void;
  openTrip: (id: string) => void;
};
