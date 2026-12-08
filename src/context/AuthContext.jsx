import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi, profileApi, referenceApi, notificationsApi } from '../services/apiClient';

const AuthContext = createContext(null);
const SESSION_MARKER_KEY = 'jammit:auth_hint';

const FALLBACK_CITIES = [
  { id: 1, name: 'Pune', slug: 'pune', state: 'Maharashtra', isActive: true, isComingSoon: false },
];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [referenceData, setReferenceData] = useState({
    cities: FALLBACK_CITIES,
    areas: [],
    instruments: [],
    genres: [],
    settings: {},
  });
  const [notifications, setNotifications] = useState({ items: [], unreadCount: 0 });

  const loadReferenceData = useCallback(async () => {
    try {
      const res = await referenceApi.bootstrap();
      if (res.success && res.data) {
        setReferenceData(res.data);
      }
    } catch {
      // Keep safe defaults
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    try {
      const res = await profileApi.getMe();
      if (res.success && res.data?.profile) {
        setProfile(res.data.profile);
        return res.data.profile;
      }
    } catch {
      setProfile(null);
    }
    return null;
  }, []);

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await notificationsApi.list({ limit: 25 });
      if (res.success && res.data) {
        setNotifications(res.data);
      }
    } catch {
      setNotifications({ items: [], unreadCount: 0 });
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function init() {
      await loadReferenceData();
      try {
        const response = await authApi.me();
        if (active && response.success && response.data?.user) {
          setUser(response.data.user);
          localStorage.setItem(SESSION_MARKER_KEY, 'true');
          await Promise.all([refreshProfile(), refreshNotifications()]);
        } else if (active) {
          setUser(null);
          setProfile(null);
          localStorage.removeItem(SESSION_MARKER_KEY);
        }
      } catch {
        if (active) {
          setUser(null);
          setProfile(null);
          localStorage.removeItem(SESSION_MARKER_KEY);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    init();
    return () => {
      active = false;
    };
  }, [loadReferenceData, refreshProfile, refreshNotifications]);

  const hydrateAfterAuth = async (authenticatedUser) => {
    setUser(authenticatedUser);
    localStorage.setItem(SESSION_MARKER_KEY, 'true');
    await Promise.all([refreshProfile(), refreshNotifications()]);
    return authenticatedUser;
  };

  const loginWithPassword = async (identifier, password) => {
    const response = await authApi.login({ identifier, password });
    if (response.success && response.data?.user) {
      return hydrateAfterAuth(response.data.user);
    }
    return null;
  };

  const requestOtp = async (identifier, purpose = 'LOGIN') => {
    return authApi.requestOtp({ identifier, email: identifier, purpose });
  };

  const verifyOtp = async (identifier, otp, purpose = 'LOGIN') => {
    const response = await authApi.verifyOtp({ identifier, email: identifier, otp, purpose });
    if (response.success && response.data?.user) {
      return hydrateAfterAuth(response.data.user);
    }
    return null;
  };

  const register = async (userData) => {
    return authApi.register(userData);
  };

  const verifyRegistrationOtp = async (payload) => {
    const response = await authApi.verifyRegistrationOtp(payload);
    if (response.success && response.data?.user) {
      const authed = await hydrateAfterAuth(response.data.user);
      return { completed: true, user: authed, nextStep: response.data.nextStep };
    }
    return { completed: false, data: response.data };
  };

  const forgotPassword = async (identifier) => authApi.forgotPassword({ identifier });

  const resetPassword = async (identifier, otp, newPassword, confirmPassword) => {
    const response = await authApi.resetPassword({ identifier, otp, newPassword, confirmPassword });
    if (response.success && response.data?.user) {
      return hydrateAfterAuth(response.data.user);
    }
    return null;
  };

  const resendOtp = async (arg1, arg2 = 'login') => {
    const payload = typeof arg1 === 'string' ? { identifier: arg1, purpose: arg2 } : arg1;
    return authApi.resendOtp(payload);
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // ignore
    }
    setUser(null);
    setProfile(null);
    setNotifications({ items: [], unreadCount: 0 });
    localStorage.removeItem(SESSION_MARKER_KEY);
  };

  const markNotificationRead = async (id) => {
    await notificationsApi.markRead(id);
    await refreshNotifications();
  };

  const markAllNotificationsRead = async () => {
    await notificationsApi.markAllRead();
    await refreshNotifications();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        profile,
        setProfile,
        loading,
        isAuthenticated: Boolean(user),
        referenceData,
        notifications,
        refreshReferenceData: loadReferenceData,
        refreshProfile,
        refreshNotifications,
        markNotificationRead,
        markAllNotificationsRead,
        loginWithPassword,
        requestOtp,
        verifyOtp,
        register,
        verifyRegistrationOtp,
        forgotPassword,
        resetPassword,
        resendOtp,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
