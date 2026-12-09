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

  const loginWithPassword = async (emailOrId, password) => {
    const response = await authApi.login({ email: emailOrId, identifier: emailOrId, password });
    if (response.success && response.data?.user) {
      return hydrateAfterAuth(response.data.user);
    }
    return null;
  };

  const register = async (userData) => {
    const response = await authApi.register(userData);
    if (response.success && response.data?.user) {
      const authed = await hydrateAfterAuth(response.data.user);
      return { user: authed, nextStep: response.data.nextStep || 'complete_profile' };
    }
    return response;
  };

  const forgotPassword = async ({ email, verificationContact }) =>
    authApi.forgotPassword({ email, identifier: email, verificationContact });

  const resetPassword = async ({ resetToken, newPassword, confirmPassword }) => {
    const response = await authApi.resetPassword({ resetToken, newPassword, confirmPassword });
    if (response.success && response.data?.user) {
      return hydrateAfterAuth(response.data.user);
    }
    return null;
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
        register,
        forgotPassword,
        resetPassword,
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
