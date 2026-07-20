import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from 'react';
import { ApiError, AuthSession, AuthUser, UserRole } from '../types/auth';
import * as authService from '../services/authService';

type AuthPhase = 'loading' | 'onboarding' | 'auth' | 'role-select' | 'app';

interface AuthContextType {
  phase: AuthPhase;
  user: AuthUser | null;
  accessToken: string | null;
  isSubmitting: boolean;
  authError: string | null;
  authMessage: string | null;
  completeOnboarding: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  /** @deprecated company signup now uses startSignup + verifySignup */
  register: (fullName: string, email: string, password: string) => Promise<void>;
  startSignup: (fullName: string, email: string, password: string, companyName: string) => Promise<string>;
  verifySignup: (email: string, code: string) => Promise<void>;
  resendSignupOtp: (email: string) => Promise<string>;
  forgotPassword: (email: string) => Promise<string>;
  resetPassword: (email: string, code: string, password: string) => Promise<string>;
  googleLogin: (idToken: string) => Promise<void>;
  setRole: (role: UserRole) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
  clearMessage: () => void;
  reportError: (message: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function getNextPhase(user: AuthUser | null, onboarded: boolean): AuthPhase {
  if (!onboarded) return 'onboarding';
  if (!user) return 'auth';
  if (!user.role) return 'role-select';
  return 'app';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<AuthPhase>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      const onboarded = await authService.hasCompletedOnboarding();

      try {
        const session = await authService.restoreSession();

        if (!mounted) return;

        if (session) {
          setUser(session.user);
          setAccessToken(session.accessToken);
          setRefreshToken(session.refreshToken);
          setPhase(getNextPhase(session.user, onboarded));
          return;
        }

        setPhase(getNextPhase(null, onboarded));
      } catch (error) {
        if (!mounted) return;

        const { accessToken, refreshToken } = await authService.getStoredTokens();
        const cachedUser = await authService.loadStoredUser();

        if (accessToken && refreshToken && cachedUser) {
          setUser(cachedUser);
          setAccessToken(accessToken);
          setRefreshToken(refreshToken);
          setPhase(getNextPhase(cachedUser, onboarded));
          return;
        }

        setPhase(onboarded ? 'auth' : 'onboarding');
      }
    }

    bootstrap();
    return () => {
      mounted = false;
    };
  }, []);

  const applySession = useCallback(async (session: AuthSession) => {
    await authService.setOnboardingComplete();
    setUser(session.user);
    setAccessToken(session.accessToken);
    setRefreshToken(session.refreshToken);
    setPhase(getNextPhase(session.user, true));
  }, []);

  const completeOnboarding = useCallback(async () => {
    await authService.setOnboardingComplete();
    setPhase(user ? getNextPhase(user, true) : 'auth');
  }, [user]);

  const login = useCallback(async (email: string, password: string) => {
    setIsSubmitting(true);
    setAuthError(null);
    setAuthMessage(null);
    try {
      const session = await authService.login({ email, password });
      await applySession(session);
    } catch (error) {
      setAuthError(error instanceof ApiError ? error.message : 'Unable to sign in');
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  }, [applySession]);

  const register = useCallback(async (fullName: string, email: string, password: string) => {
    setIsSubmitting(true);
    setAuthError(null);
    setAuthMessage(null);
    try {
      const session = await authService.register({ fullName, email, password });
      await applySession(session);
    } catch (error) {
      setAuthError(error instanceof ApiError ? error.message : 'Unable to create account');
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  }, [applySession]);

  const startSignup = useCallback(
    async (fullName: string, email: string, password: string, companyName: string) => {
      setIsSubmitting(true);
      setAuthError(null);
      setAuthMessage(null);
      try {
        const result = await authService.startCompanySignup({
          fullName,
          email,
          password,
          companyName,
        });
        setAuthMessage(result.message);
        return result.message;
      } catch (error) {
        const message = error instanceof ApiError ? error.message : 'Unable to start signup';
        setAuthError(message);
        throw error;
      } finally {
        setIsSubmitting(false);
      }
    },
    [],
  );

  const verifySignup = useCallback(
    async (email: string, code: string) => {
      setIsSubmitting(true);
      setAuthError(null);
      setAuthMessage(null);
      try {
        const session = await authService.verifyCompanySignup({ email, code });
        await applySession(session);
      } catch (error) {
        setAuthError(error instanceof ApiError ? error.message : 'Unable to verify signup');
        throw error;
      } finally {
        setIsSubmitting(false);
      }
    },
    [applySession],
  );

  const resendSignupOtp = useCallback(async (email: string) => {
    setIsSubmitting(true);
    setAuthError(null);
    setAuthMessage(null);
    try {
      const result = await authService.resendCompanySignupOtp(email);
      setAuthMessage(result.message);
      return result.message;
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Unable to resend code';
      setAuthError(message);
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const forgotPassword = useCallback(async (email: string) => {
    setIsSubmitting(true);
    setAuthError(null);
    setAuthMessage(null);
    try {
      const result = await authService.forgotPassword(email);
      setAuthMessage(result.message);
      return result.message;
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Unable to send reset email';
      setAuthError(message);
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const resetPassword = useCallback(async (email: string, code: string, password: string) => {
    setIsSubmitting(true);
    setAuthError(null);
    setAuthMessage(null);
    try {
      const result = await authService.resetPassword({ email, code, password });
      setAuthMessage(result.message);
      return result.message;
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Unable to reset password';
      setAuthError(message);
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const googleLogin = useCallback(async (idToken: string) => {
    setIsSubmitting(true);
    setAuthError(null);
    setAuthMessage(null);
    try {
      const session = await authService.googleLogin(idToken);
      await applySession(session);
    } catch (error) {
      setAuthError(error instanceof ApiError ? error.message : 'Unable to sign in with Google');
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  }, [applySession]);

  const setRole = useCallback(async (role: UserRole) => {
    if (!accessToken) {
      throw new Error('Not authenticated');
    }

    setIsSubmitting(true);
    setAuthError(null);
    try {
      const updatedUser = await authService.updateRole(accessToken, role);
      setUser(updatedUser);
      setPhase('app');
    } catch (error) {
      setAuthError(error instanceof ApiError ? error.message : 'Unable to save role');
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  }, [accessToken]);

  const logout = useCallback(async () => {
    setIsSubmitting(true);
    try {
      await authService.logout(refreshToken);
    } finally {
      setUser(null);
      setAccessToken(null);
      setRefreshToken(null);
      setPhase('auth');
      setIsSubmitting(false);
    }
  }, [refreshToken]);

  const clearError = useCallback(() => setAuthError(null), []);
  const clearMessage = useCallback(() => setAuthMessage(null), []);
  const reportError = useCallback((message: string) => setAuthError(message), []);

  const value = useMemo(
    () => ({
      phase,
      user,
      accessToken,
      isSubmitting,
      authError,
      authMessage,
      completeOnboarding,
      login,
      register,
      startSignup,
      verifySignup,
      resendSignupOtp,
      forgotPassword,
      resetPassword,
      googleLogin,
      setRole,
      logout,
      clearError,
      clearMessage,
      reportError,
    }),
    [
      phase,
      user,
      accessToken,
      isSubmitting,
      authError,
      authMessage,
      completeOnboarding,
      login,
      register,
      startSignup,
      verifySignup,
      resendSignupOtp,
      forgotPassword,
      resetPassword,
      googleLogin,
      setRole,
      logout,
      clearError,
      clearMessage,
      reportError,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
