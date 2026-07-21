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
import type { AuthUser } from '../types/auth';
import { canAny, type Permission, type PermissionHolder, type UserRole } from './permissions';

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
 * are derived by filtering this list against their effective permissions.
 * `home` and `profile` are always shown.
 */
const NAV: NavEntry[] = [
  { tab: 'home', label: 'Home', icon: LayoutDashboard, anyOf: ['dashboard:view'] },
  { tab: 'trips', label: 'Trips', icon: Route, anyOf: ['trips:view', 'trips:drive'] },
  { tab: 'map', label: 'Map', icon: MapIcon, anyOf: ['tracking:view', 'tracking:own'] },
  { tab: 'vehicles', label: 'Vehicles', icon: Truck, anyOf: ['vehicles:view', 'tracking:own'] },
  { tab: 'drivers', label: 'Drivers', icon: Users, anyOf: ['drivers:view'] },
  { tab: 'maintenance', label: 'Maintenance', icon: Wrench, anyOf: ['maintenance:view', 'maintenance:manage', 'maintenance:report'] },
  {
    tab: 'finance',
    label: 'Finance',
    icon: DollarSign,
    anyOf: ['billing:manage', 'billing:view', 'reports:finance'],
  },
  {
    tab: 'reports',
    label: 'Reports',
    icon: FileText,
    anyOf: ['reports:fleet', 'reports:driver', 'reports:maintenance', 'reports:finance'],
  },
  { tab: 'support', label: 'Support', icon: LifeBuoy, anyOf: ['tickets:manage'] },
  { tab: 'shipments', label: 'Shipments', icon: Package, anyOf: ['shipments:track'] },
  { tab: 'ai', label: 'AI', icon: Sparkles, anyOf: ['ai:view'], badge: 1 },
  { tab: 'admin', label: 'Admin', icon: Building2, anyOf: ['company:manage'] },
  { tab: 'profile', label: 'Profile', icon: User, anyOf: ['settings:profile', 'settings:manage'] },
];

/** Preferred tabs for the bottom bar (after Home, before Profile). */
const BOTTOM_EXTRA_ORDER: Tab[] = [
  'trips',
  'map',
  'vehicles',
  'shipments',
  'drivers',
  'ai',
  'maintenance',
  'reports',
  'finance',
  'support',
  'admin',
];

export function navForUser(user: PermissionHolder | AuthUser | null | undefined): NavEntry[] {
  const list = NAV.filter((entry) => {
    if (entry.tab === 'home' || entry.tab === 'profile') return true;
    return canAny(user, entry.anyOf);
  });
  if (!list.some((e) => e.tab === 'profile')) {
    list.push(NAV[NAV.length - 1]);
  }
  return list;
}

export type SplitNav = {
  /** Up to 4 primary tabs for the bottom bar. */
  bottom: NavEntry[];
  /** Remaining destinations for the side drawer. */
  drawer: NavEntry[];
  /** Full permitted list. */
  all: NavEntry[];
};

/**
 * Bottom bar: Home + up to 2 role-useful tabs + Profile (max 4).
 * Everything else goes in the drawer.
 */
export function splitNavForUser(user: PermissionHolder | AuthUser | null | undefined): SplitNav {
  const all = navForUser(user);
  const home = all.find((e) => e.tab === 'home');
  const profile = all.find((e) => e.tab === 'profile');
  const middlePool = all.filter((e) => e.tab !== 'home' && e.tab !== 'profile');

  const extras: NavEntry[] = [];
  for (const tab of BOTTOM_EXTRA_ORDER) {
    const hit = middlePool.find((e) => e.tab === tab);
    if (hit) extras.push(hit);
    if (extras.length >= 2) break;
  }
  if (extras.length < 2) {
    for (const entry of middlePool) {
      if (extras.some((e) => e.tab === entry.tab)) continue;
      extras.push(entry);
      if (extras.length >= 2) break;
    }
  }

  const bottom = [home, ...extras, profile].filter(Boolean) as NavEntry[];
  const bottomIds = new Set(bottom.map((e) => e.tab));
  const drawer = all.filter((e) => !bottomIds.has(e.tab));

  return { bottom, drawer, all };
}

/** @deprecated Prefer navForUser(user) so server permissions apply. */
export function navForRoles(roles: UserRole[] | null | undefined): NavEntry[] {
  return navForUser({ roles });
}

export function defaultTabForUser(user: PermissionHolder | AuthUser | null | undefined): Tab {
  return navForUser(user)[0]?.tab ?? 'home';
}

export function defaultTabForRoles(roles: UserRole[] | null | undefined): Tab {
  return defaultTabForUser({ roles });
}

/** App bar heading for each tab (may differ from short bottom-nav labels). */
const SCREEN_TITLES: Record<Tab, string> = {
  home: 'Home',
  trips: 'Trips',
  map: 'Map',
  vehicles: 'Vehicles',
  drivers: 'Drivers',
  maintenance: 'Maintenance',
  finance: 'Finance',
  reports: 'Reports',
  support: 'Support',
  shipments: 'Shipments',
  ai: 'AI Insights',
  admin: 'Admin',
  profile: 'Profile',
};

export function screenTitleForTab(tab: Tab): string {
  return SCREEN_TITLES[tab] ?? 'Home';
}
