import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { adminAuthApi } from '../services/adminApi.js';

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get('token');
    if (urlToken) {
      localStorage.setItem('bookstore_admin_token', urlToken);
      window.history.replaceState({}, '', window.location.pathname);
    }

    const token = urlToken || localStorage.getItem('bookstore_admin_token');
    if (!token) {
      setAdmin(null);
      setLoading(false);
      return;
    }
    try {
      const profile = await adminAuthApi.me();
      if (profile.role !== 'admin') {
        localStorage.removeItem('bookstore_admin_token');
        setAdmin(null);
      } else {
        setAdmin(profile);
      }
    } catch {
      localStorage.removeItem('bookstore_admin_token');
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async (email, password) => {
    const res = await adminAuthApi.login({ email, password });
    if (res.user?.role !== 'admin') {
      throw new Error('Admin privileges required.');
    }
    if (res.session?.accessToken) {
      localStorage.setItem('bookstore_admin_token', res.session.accessToken);
    }
    setAdmin(res.user);
    return res;
  };

  const logout = async () => {
    try {
      await adminAuthApi.logout();
    } catch {
      // ignore
    }
    localStorage.removeItem('bookstore_admin_token');
    setAdmin(null);
  };

  return (
    <AdminAuthContext.Provider
      value={{
        admin,
        loading,
        isAuthenticated: Boolean(admin && admin.role === 'admin'),
        login,
        logout,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used within AdminAuthProvider');
  return ctx;
}
