import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/axios.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('tbyb_user');
    return raw ? JSON.parse(raw) : null;
  });
  const [loading, setLoading] = useState(true);

  // On mount, if a token exists, refresh the user profile
  useEffect(() => {
    const token = localStorage.getItem('tbyb_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then(({ data }) => persist(data.user, token))
      .catch(() => logout())
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const persist = (u, token) => {
    setUser(u);
    localStorage.setItem('tbyb_user', JSON.stringify(u));
    if (token) localStorage.setItem('tbyb_token', token);
  };

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    persist(data.user, data.token);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    persist(data.user, data.token);
    return data.user;
  };

  const updateProfile = async (payload) => {
    const { data } = await api.put('/auth/me', payload);
    persist(data.user);
    return data.user;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('tbyb_user');
    localStorage.removeItem('tbyb_token');
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, updateProfile, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
