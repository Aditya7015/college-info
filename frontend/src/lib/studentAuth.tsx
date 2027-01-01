'use client';

import { apiFetch } from '@/lib/api';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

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
  updateProfile: (patch: {
    examRank?: string;
    targetCounseling?: string;
    homeState?: string;
    phone?: string;
  }) => Promise<void>;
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
    try {
      const savedToken = localStorage.getItem(TOKEN_KEY);
      const savedUserRaw = localStorage.getItem(USER_KEY);
      if (savedToken && savedUserRaw) {
        const parsed = JSON.parse(savedUserRaw) as StudentUser;
        setToken(savedToken);
        setUser(parsed);
        // Refresh profile silently in background
        apiFetch<StudentUser>('/auth/student/me', {
          headers: { Authorization: `Bearer ${savedToken}` },
        })
          .then((fresh) => {
            setUser(fresh);
            localStorage.setItem(USER_KEY, JSON.stringify(fresh));
          })
          .catch(() => {
            // Token expired or invalid
            localStorage.removeItem(TOKEN_KEY);
            localStorage.removeItem(USER_KEY);
            setToken(null);
            setUser(null);
          });
      }
    } catch {
      // Ignore storage errors
    } finally {
      setReady(true);
    }
  }, []);

  const persistSession = useCallback((nextToken: string, nextUser: StudentUser) => {
    setToken(nextToken);
    setUser(nextUser);
    try {
      localStorage.setItem(TOKEN_KEY, nextToken);
      localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    } catch {
      // Ignore storage errors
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
      persistSession(res.accessToken, res.user);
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
      persistSession(res.accessToken, res.user);
      setModalOpen(false);
      return res.user;
    },
    [persistSession],
  );

  const updateProfile = useCallback(
    async (patch: {
      examRank?: string;
      targetCounseling?: string;
      homeState?: string;
      phone?: string;
    }) => {
      if (!token) return;
      try {
        const updated = await apiFetch<StudentUser>('/auth/student/me', {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify(patch),
        });
        setUser(updated);
        localStorage.setItem(USER_KEY, JSON.stringify(updated));
      } catch {
        // Non-blocking background sync
      }
    },
    [token],
  );

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch {
      // Ignore
    }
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
        updateProfile,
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
