import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import authService from '../services/authService';

const AUTH_USER_KEY = 'hm_user';
const AUTH_TOKEN_KEY = 'hm_access_token';

const getStoredUser = () => {
  try {
    const raw = localStorage.getItem(AUTH_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_error) {
    return null;
  }
};

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser);
  const [loading, setLoading] = useState(true);

  const persistAuth = useCallback((incomingUser, accessToken) => {
    setUser(incomingUser || null);
    if (incomingUser) {
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(incomingUser));
    } else {
      localStorage.removeItem(AUTH_USER_KEY);
    }
    if (accessToken) {
      localStorage.setItem(AUTH_TOKEN_KEY, accessToken);
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  }, []);

  const login = useCallback(
    async (payload) => {
      const response = await authService.login(payload);
      persistAuth(response.user, response.accessToken);
      return response;
    },
    [persistAuth],
  );

  const register = useCallback(
    async (payload) => {
      const response = await authService.register(payload);
      persistAuth(response.user, response.accessToken);
      return response;
    },
    [persistAuth],
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch (_error) {
      // no-op
    } finally {
      persistAuth(null, null);
    }
  }, [persistAuth]);

  const refreshSession = useCallback(async () => {
    const response = await authService.refreshToken();
    persistAuth(response.user, response.accessToken);
    return response;
  }, [persistAuth]);

  useEffect(() => {
    const syncAuth = async () => {
      if (!localStorage.getItem(AUTH_TOKEN_KEY)) {
        setLoading(false);
        return;
      }
      try {
        const me = await authService.getMe();
        persistAuth(me, localStorage.getItem(AUTH_TOKEN_KEY));
      } catch (_error) {
        try {
          await refreshSession();
        } catch (_refreshError) {
          persistAuth(null, null);
        }
      } finally {
        setLoading(false);
      }
    };

    syncAuth();
  }, [persistAuth, refreshSession]);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      refreshSession,
      hasRole: (roles) => {
        if (!user) {
          return false;
        }
        const normalized = Array.isArray(roles) ? roles : [roles];
        return normalized.includes(user.role);
      },
    }),
    [user, loading, login, register, logout, refreshSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used inside AuthProvider');
  }
  return context;
}
