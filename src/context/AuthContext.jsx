import React, { createContext, useContext, useState, useEffect } from 'react';
import { getProfile, logoutUser } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [authToken, setAuthToken] = useState(() => {
    return localStorage.getItem('vastra_auth_token') || localStorage.getItem('aura_auth_token') || null;
  });

  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('vastra_user') || localStorage.getItem('aura_user');
    try {
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // Validate session on initial load
  useEffect(() => {
    async function verifySession() {
      if (!authToken) {
        setIsAuthLoading(false);
        return;
      }
      try {
        const res = await getProfile(authToken);
        if (res && res.user) {
          setCurrentUser(res.user);
          localStorage.setItem('vastra_user', JSON.stringify(res.user));
        }
      } catch (err) {
        console.warn('Session expired or invalid:', err.message);
        localStorage.removeItem('vastra_auth_token');
        localStorage.removeItem('vastra_user');
        localStorage.removeItem('aura_auth_token');
        localStorage.removeItem('aura_user');
        setAuthToken(null);
        setCurrentUser(null);
      } finally {
        setIsAuthLoading(false);
      }
    }
    verifySession();
  }, [authToken]);

  const login = (token, user) => {
    setAuthToken(token);
    setCurrentUser(user);
    localStorage.setItem('vastra_auth_token', token);
    localStorage.setItem('vastra_user', JSON.stringify(user));
  };

  const logout = async () => {
    try {
      if (authToken) {
        await logoutUser(authToken);
      }
    } catch {
      // Ignore network errors
    } finally {
      setAuthToken(null);
      setCurrentUser(null);
      localStorage.removeItem('vastra_auth_token');
      localStorage.removeItem('vastra_user');
      localStorage.removeItem('aura_auth_token');
      localStorage.removeItem('aura_user');
    }
  };

  const updateUser = (userData) => {
    setCurrentUser(userData);
    localStorage.setItem('vastra_user', JSON.stringify(userData));
  };

  const refreshProfile = async (overrideToken = null) => {
    const activeToken = overrideToken || authToken;
    if (!activeToken) return null;
    const res = await getProfile(activeToken);
    if (res && res.user) {
      if (overrideToken) {
        setAuthToken(overrideToken);
        localStorage.setItem('vastra_auth_token', overrideToken);
      }
      setCurrentUser(res.user);
      localStorage.setItem('vastra_user', JSON.stringify(res.user));
      return res.user;
    }
    return null;
  };

  const isAdmin = Boolean(
    currentUser?.role === 'ROLE_ADMIN' ||
    currentUser?.role === 'ADMIN' ||
    currentUser?.roles?.includes('ROLE_ADMIN') ||
    currentUser?.roles?.includes('ADMIN')
  );

  const value = {
    currentUser,
    user: currentUser,
    authToken,
    isAuthenticated: Boolean(authToken && currentUser),
    isAuthLoading,
    loading: isAuthLoading,
    isAdmin,
    login,
    logout,
    updateUser,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
