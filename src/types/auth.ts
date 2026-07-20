import type { UserRole } from '../config/permissions';

export type { UserRole };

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
