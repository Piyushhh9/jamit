import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../services/apiClient';

const AuthContext = createContext(null);
const SESSION_MARKER_KEY = 'jammit:auth_hint';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore authenticated session on initial load
  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const response = await authApi.me();
        if (active && response.success && response.data?.user) {
          setUser(response.data.user);
          localStorage.setItem(SESSION_MARKER_KEY, 'true');
        } else if (active) {
          setUser(null);
          localStorage.removeItem(SESSION_MARKER_KEY);
        }
      } catch {
        if (active) {
          setUser(null);
          localStorage.removeItem(SESSION_MARKER_KEY);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    checkSession();
    return () => {
      active = false;
    };
  }, []);

  // 1. Password login
  const loginWithPassword = async (identifier, password) => {
    const response = await authApi.login({ identifier, password });
    if (response.success && response.data?.user) {
      setUser(response.data.user);
      localStorage.setItem(SESSION_MARKER_KEY, 'true');
    }
    return response.data?.user;
  };

  // 2. Request OTP
  const requestOtp = async (identifier, purpose = 'login') => {
    return authApi.requestOtp({ identifier, purpose });
  };

  // 3. Verify OTP login
  const verifyOtp = async (identifier, otp, purpose = 'login') => {
    const response = await authApi.verifyOtp({ identifier, otp, purpose });
    if (response.success && response.data?.user) {
      setUser(response.data.user);
      localStorage.setItem(SESSION_MARKER_KEY, 'true');
    }
    return response.data?.user;
  };

  // 4. Register
  const register = async (userData) => {
    return authApi.register(userData);
  };

  // 5. Verify Registration OTP
  const verifyRegistrationOtp = async (identifier, otp) => {
    const response = await authApi.verifyRegistrationOtp({ identifier, otp });
    if (response.success && response.data?.user) {
      setUser(response.data.user);
      localStorage.setItem(SESSION_MARKER_KEY, 'true');
    }
    return response.data?.user;
  };

  // 6. Forgot password
  const forgotPassword = async (identifier) => {
    return authApi.forgotPassword({ identifier });
  };

  // 7. Reset password
  const resetPassword = async (identifier, otp, newPassword, confirmPassword) => {
    const response = await authApi.resetPassword({
      identifier,
      otp,
      newPassword,
      confirmPassword,
    });
    if (response.success && response.data?.user) {
      setUser(response.data.user);
      localStorage.setItem(SESSION_MARKER_KEY, 'true');
    }
    return response.data?.user;
  };

  // 8. Resend OTP
  const resendOtp = async (identifier, purpose = 'login') => {
    return authApi.resendOtp({ identifier, purpose });
  };

  // 9. Logout
  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Ignore network errors on logout
    }
    setUser(null);
    localStorage.removeItem(SESSION_MARKER_KEY);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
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

