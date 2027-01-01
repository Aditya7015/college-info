import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch } from './api';

export interface StudentUser {
  id: string;
  email: string;
  name: string;
  role: string;
  phone: string | null;
  examRank: string | null;
  targetCounseling: string | null;
  homeState: string | null;
}

export interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  otp: string;
  examRank?: string;
  targetCounseling?: string;
  homeState?: string;
}

export interface SendOtpPayload {
  name: string;
  email: string;
  phone: string;
}

export interface AuthModalOptions {
  mode?: 'login' | 'register';
  reason?: string;
  prefillRank?: string;
  prefillCounseling?: string;
  prefillHomeState?: string;
}

interface StudentAuthContextValue {
  user: StudentUser | null;
  token: string | null;
  ready: boolean;
  modalOpen: boolean;
  modalOptions: AuthModalOptions;
  openAuthModal: (options?: AuthModalOptions) => void;
  closeAuthModal: () => void;
  sendOtp: (payload: SendOtpPayload) => Promise<{ cooldownSeconds: number; expiresInSeconds: number }>;
  forgotPassword: (email: string) => Promise<{ cooldownSeconds: number; channels?: { email: boolean; whatsapp: boolean } }>;
  resetPassword: (payload: { email: string; otp: string; newPassword: string }) => Promise<{ reset: boolean; message: string }>;
  login: (email: string, password: string) => Promise<StudentUser>;
  register: (payload: RegisterPayload) => Promise<StudentUser>;
  logout: () => void;
}

const TOKEN_KEY = 'ci_student_token';
const USER_KEY = 'ci_student_user';

const StudentAuthContext = createContext<StudentAuthContextValue | null>(null);

export function StudentAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<StudentUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalOptions, setModalOptions] = useState<AuthModalOptions>({ mode: 'register' });

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [savedToken, savedUserRaw] = await Promise.all([
          AsyncStorage.getItem(TOKEN_KEY),
          AsyncStorage.getItem(USER_KEY),
        ]);
        if (mounted && savedToken && savedUserRaw) {
          setToken(savedToken);
          setUser(JSON.parse(savedUserRaw) as StudentUser);
          apiFetch<StudentUser>('/auth/student/me', {
            headers: { Authorization: `Bearer ${savedToken}` },
          })
            .then(async (fresh) => {
              if (!mounted) return;
              setUser(fresh);
              await AsyncStorage.setItem(USER_KEY, JSON.stringify(fresh));
            })
            .catch(async () => {
              if (!mounted) return;
              setToken(null);
              setUser(null);
              await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
            });
        }
      } catch {
        // Ignore storage errors
      } finally {
        if (mounted) setReady(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const persistSession = useCallback(async (nextToken: string, nextUser: StudentUser) => {
    setToken(nextToken);
    setUser(nextUser);
    try {
      await AsyncStorage.setItem(TOKEN_KEY, nextToken);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    } catch {
      // Ignore
    }
  }, []);

  const openAuthModal = useCallback((options?: AuthModalOptions) => {
    setModalOptions({
      mode: options?.mode ?? 'register',
      reason: options?.reason,
      prefillRank: options?.prefillRank,
      prefillCounseling: options?.prefillCounseling,
      prefillHomeState: options?.prefillHomeState,
    });
    setModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setModalOpen(false);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await apiFetch<{ accessToken: string; user: StudentUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      await persistSession(res.accessToken, res.user);
      setModalOpen(false);
      return res.user;
    },
    [persistSession],
  );

  const sendOtp = useCallback(async (payload: SendOtpPayload) => {
    return apiFetch<{ cooldownSeconds: number; expiresInSeconds: number }>('/auth/send-otp', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }, []);

  const forgotPassword = useCallback(async (email: string) => {
    return apiFetch<{ cooldownSeconds: number; channels?: { email: boolean; whatsapp: boolean } }>(
      '/auth/forgot-password',
      {
        method: 'POST',
        body: JSON.stringify({ email }),
      },
    );
  }, []);

  const resetPassword = useCallback(
    async (payload: { email: string; otp: string; newPassword: string }) => {
      return apiFetch<{ reset: boolean; message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    [],
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const res = await apiFetch<{ accessToken: string; user: StudentUser }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await persistSession(res.accessToken, res.user);
      setModalOpen(false);
      return res.user;
    },
    [persistSession],
  );

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]).catch(() => {});
  }, []);

  return (
    <StudentAuthContext.Provider
      value={{
        user,
        token,
        ready,
        modalOpen,
        modalOptions,
        openAuthModal,
        closeAuthModal,
        sendOtp,
        forgotPassword,
        resetPassword,
        login,
        register,
        logout,
      }}
    >
      {children}
    </StudentAuthContext.Provider>
  );
}

export function useStudentAuth() {
  const ctx = useContext(StudentAuthContext);
  if (!ctx) {
    throw new Error('useStudentAuth must be used inside StudentAuthProvider');
  }
  return ctx;
}
