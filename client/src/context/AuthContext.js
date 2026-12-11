import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';

const AuthContext = createContext();

const SERVER_URL = process.env.REACT_APP_SERVER_URL || 'http://localhost:5000';
export const API_URL = `${SERVER_URL}/api`;
export const socket = io(SERVER_URL, { autoConnect: true });

// Attach the stored JWT to every API request.
function applyToken(token) {
  if (token) axios.defaults.headers.common.Authorization = `Bearer ${token}`;
  else delete axios.defaults.headers.common.Authorization;
}
applyToken(localStorage.getItem('aetherium_token'));

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('aetherium_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('aetherium_token') || null);
  const [marketStats, setMarketStats] = useState({
    price: 1.25,
    history: []
  });

  const logout = useCallback(() => {
    applyToken(null);
    setUser(null);
    setToken(null);
    localStorage.removeItem('aetherium_user');
    localStorage.removeItem('aetherium_token');
  }, []);

  // Expired/invalid session -> sign out instead of failing silently on every request.
  useEffect(() => {
    const id = axios.interceptors.response.use(
      (res) => res,
      (err) => {
        if (err.response?.status === 401 && localStorage.getItem('aetherium_token')) logout();
        return Promise.reject(err);
      }
    );
    return () => axios.interceptors.response.eject(id);
  }, [logout]);

  const refreshUserData = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/wallet/profile`);
      if (res.data) {
        setUser((prev) => {
          const updated = { ...prev, ...res.data };
          localStorage.setItem('aetherium_user', JSON.stringify(updated));
          return updated;
        });
      }
    } catch (err) {
      console.warn('Could not refresh user profile:', err.message);
    }
  }, []);

  useEffect(() => {
    if (token) refreshUserData();
  }, [token, refreshUserData]);

  useEffect(() => {
    axios
      .get(`${API_URL}/market/stats`)
      .then((res) => setMarketStats((prev) => ({ ...prev, ...res.data })))
      .catch(() => {});

    const MAX_POINTS = 450; // one hour at 8s ticks, matches the server
    socket.on('priceSnapshot', (data) => {
      setMarketStats((prev) => ({ ...prev, price: data.price, history: data.history || prev.history }));
    });
    socket.on('priceUpdate', (data) => {
      setMarketStats((prev) => ({
        ...prev,
        price: data.price,
        history: data.point ? [...prev.history, data.point].slice(-MAX_POINTS) : prev.history
      }));
    });
    return () => {
      socket.off('priceUpdate');
      socket.off('priceSnapshot');
    };
  }, []);

  const login = (userData, jwtToken) => {
    applyToken(jwtToken);
    setUser(userData);
    setToken(jwtToken);
    localStorage.setItem('aetherium_user', JSON.stringify(userData));
    localStorage.setItem('aetherium_token', jwtToken);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, refreshUserData, marketStats, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
