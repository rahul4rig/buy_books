import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../services/storeApi.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const token = localStorage.getItem('bookstore_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const profile = await authApi.me();
      setUser(profile);
    } catch {
      localStorage.removeItem('bookstore_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async (identifier, password) => {
    const res = await authApi.login({ identifier, password });
    if (res.session?.accessToken) {
      localStorage.setItem('bookstore_token', res.session.accessToken);
    }
    setUser(res.user);
    return res;
  };

  const register = async (payload) => {
    const res = await authApi.register(payload);
    if (res.session?.accessToken) {
      localStorage.setItem('bookstore_token', res.session.accessToken);
      setUser(res.user);
    }
    return res;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Ignore network errors on logout
    }
    localStorage.removeItem('bookstore_token');
    setUser(null);
  };

  const updateProfile = async (payload) => {
    const updated = await authApi.updateProfile(payload);
    setUser(updated);
    return updated;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        updateProfile,
        refreshUser: loadSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
