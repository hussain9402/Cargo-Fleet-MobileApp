import {
  Building2,
  DollarSign,
  FileText,
  LayoutDashboard,
  LifeBuoy,
  Map as MapIcon,
  Package,
  Route,
  Sparkles,
  Truck,
  User,
  Users,
  Wrench,
} from 'lucide-react-native';
import type { ComponentType } from 'react';
import type { Tab } from '../types/navigation';
import { canAny, type Permission, type UserRole } from './permissions';

export interface NavEntry {
  tab: Tab;
  label: string;
  icon: ComponentType<{ size?: number; color?: string }>;
  /** Visible if the user holds ANY of these permissions. */
  anyOf: Permission[];
  badge?: number;
}

/**
 * Master navigation list in priority order. The visible tabs for a given user
 * are derived by filtering this list against their roles' permissions.
 * `home` and `profile` are always shown.
 */
const NAV: NavEntry[] = [
  { tab: 'home', label: 'Home', icon: LayoutDashboard, anyOf: ['dashboard:view'] },
  { tab: 'trips', label: 'Trips', icon: Route, anyOf: ['trips:view', 'trips:drive'] },
  { tab: 'map', label: 'Map', icon: MapIcon, anyOf: ['tracking:view', 'tracking:own'] },
  { tab: 'vehicles', label: 'Vehicles', icon: Truck, anyOf: ['vehicles:view', 'tracking:own'] },
  { tab: 'drivers', label: 'Drivers', icon: Users, anyOf: ['drivers:view'] },
  { tab: 'maintenance', label: 'Service', icon: Wrench, anyOf: ['maintenance:view', 'maintenance:manage'] },
  { tab: 'finance', label: 'Finance', icon: DollarSign, anyOf: ['billing:manage', 'reports:finance'] },
  { tab: 'reports', label: 'Reports', icon: FileText, anyOf: ['reports:fleet', 'reports:driver', 'reports:maintenance', 'reports:finance'] },
  { tab: 'support', label: 'Support', icon: LifeBuoy, anyOf: ['tickets:manage'] },
  { tab: 'shipments', label: 'Shipments', icon: Package, anyOf: ['shipments:track'] },
  { tab: 'ai', label: 'AI', icon: Sparkles, anyOf: ['ai:view'], badge: 1 },
  { tab: 'admin', label: 'Admin', icon: Building2, anyOf: ['company:manage'] },
  { tab: 'profile', label: 'Profile', icon: User, anyOf: ['settings:profile', 'settings:manage'] },
];

export function navForRoles(roles: UserRole[] | null | undefined): NavEntry[] {
  const list = NAV.filter((entry) => {
    if (entry.tab === 'home' || entry.tab === 'profile') return true;
    return canAny(roles, entry.anyOf);
  });
  // Guarantee profile is present even for odd role sets.
  if (!list.some((e) => e.tab === 'profile')) {
    list.push(NAV[NAV.length - 1]);
  }
  return list;
}

export function defaultTabForRoles(roles: UserRole[] | null | undefined): Tab {
  return navForRoles(roles)[0]?.tab ?? 'home';
}
