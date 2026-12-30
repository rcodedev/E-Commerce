import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, registerUnauthorizedHandler, TOKEN_STORAGE_KEY } from '../lib/api';
import { isTokenExpired, normalizeRole, parseJwt } from '../lib/format';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

function readInitialAuth() {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (!token || isTokenExpired(token)) {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    return { token: null, role: null, email: null };
  }
  const payload = parseJwt(token);
  return {
    token,
    role: normalizeRole(payload?.role),
    email: payload?.sub || null,
  };
}

export function AuthProvider({ children }) {
  const { notify } = useToast();
  const [auth, setAuth] = useState(readInitialAuth);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(readInitialAuth().token));

  const logout = useCallback((silent = false) => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setAuth({ token: null, role: null, email: null });
    setUser(null);
    if (!silent) {
      notify('You have been signed out.', 'info');
    }
  }, [notify]);

  useEffect(() => {
    registerUnauthorizedHandler((msg) => {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      setAuth({ token: null, role: null, email: null });
      setUser(null);
      notify(msg || 'Your session expired. Please sign in again.', 'warning', 6000);
    });
    return () => registerUnauthorizedHandler(null);
  }, [notify]);

  const fetchProfile = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token || isTokenExpired(token)) {
      setLoading(false);
      return null;
    }
    setLoading(true);
    try {
      const data = await api.me();
      setUser(data.user);
      const role = normalizeRole(data.user?.role || parseJwt(token)?.role);
      setAuth({ token, role, email: data.user?.email || parseJwt(token)?.sub });
      return data.user;
    } catch {
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (auth.token) {
      fetchProfile();
    } else {
      setLoading(false);
    }
  }, [auth.token, fetchProfile]);

  const login = useCallback(async (email, password) => {
    const data = await api.login({ email, password });
    const token = data.token;
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    const payload = parseJwt(token);
    const role = normalizeRole(payload?.role);
    setAuth({ token, role, email: payload?.sub || email });

    try {
      const profile = await api.me();
      setUser(profile.user);
      return { role: normalizeRole(profile.user?.role) || role, user: profile.user };
    } catch {
      return { role, user: null };
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        token: auth.token,
        role: auth.role,
        email: auth.email,
        user,
        isAuthenticated: Boolean(auth.token),
        loading,
        login,
        logout,
        refreshUser: fetchProfile,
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
