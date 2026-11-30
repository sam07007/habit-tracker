import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import api from '../services/api';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const { data } = await api.get('/auth/me');
    setUser(data.data.user);
    return data.data.user;
  }, []);

  useEffect(() => {
    api.get('/auth/me')
      .then(({ data }) => setUser(data.data.user))
      .catch(error => {
        if (error.response?.status !== 401) console.error('Unable to restore session:', error);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async credentials => {
    const { data } = await api.post('/auth/login', credentials);
    setUser(data.data.user);
    return data;
  };
  const register = async payload => {
    const { data } = await api.post('/auth/register', payload);
    setUser(data.data.user);
    return data;
  };
  const logout = async () => {
    await api.post('/auth/logout');
    localStorage.setItem('habitflow_guest_disabled', 'true');
    setUser(null);
  };

  const value = useMemo(() => ({ user, setUser, loading, login, register, logout, refreshUser }), [user, loading, refreshUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
