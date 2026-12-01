import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('cricauction_auth_user') || localStorage.getItem('dpl_auth_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('cricauction_auth_token') || localStorage.getItem('dpl_auth_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const verifyAuth = async () => {
      const storedToken = localStorage.getItem('cricauction_auth_token') || localStorage.getItem('dpl_auth_token');
      if (storedToken) {
        try {
          const res = await authAPI.getMe();
          if (res.success && res.data) {
            setUser(res.data);
            localStorage.setItem('cricauction_auth_user', JSON.stringify(res.data));
          }
        } catch (err) {
          console.error('Session expired or invalid token', err);
          logout();
        }
      }
      setLoading(false);
    };

    verifyAuth();
  }, []);

  const login = async (credentials) => {
    const res = await authAPI.login(credentials);
    if (res.success && res.data) {
      const authData = res.data;
      setToken(authData.token);
      setUser(authData);
      localStorage.setItem('cricauction_auth_token', authData.token);
      localStorage.setItem('cricauction_auth_user', JSON.stringify(authData));
      return authData;
    }
    throw new Error(res.message || 'Login failed');
  };

  const register = async (data) => {
    const res = await authAPI.register(data);
    if (res.success && res.data) {
      const authData = res.data;
      setToken(authData.token);
      setUser(authData);
      localStorage.setItem('cricauction_auth_token', authData.token);
      localStorage.setItem('cricauction_auth_user', JSON.stringify(authData));
      return authData;
    }
    throw new Error(res.message || 'Registration failed');
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('cricauction_auth_token');
    localStorage.removeItem('cricauction_auth_user');
    localStorage.removeItem('dpl_auth_token');
    localStorage.removeItem('dpl_auth_user');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token,
        isSuperAdmin: user?.role === 'ROLE_SUPER_ADMIN',
        loading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
