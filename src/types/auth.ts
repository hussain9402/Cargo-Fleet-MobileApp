import type { Permission, UserRole } from '../config/permissions';

export type { UserRole, Permission };

export type Company = {
  id: string;
  name: string;
  status: 'active' | 'suspended';
  logoUrl?: string | null;
};

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole | null;
  roles: UserRole[];
  /** Effective permissions from the server (role + workspace overrides). */
  permissions?: Permission[];
  companyId: string | null;
  company: Company | null;
};

export type AuthSession = {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
};

export type AuthResponse = AuthSession;

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}
