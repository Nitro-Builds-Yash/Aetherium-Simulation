import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { io } from 'socket.io-client';

const AuthContext = createContext();

// Set VITE_SERVER_URL (or the older REACT_APP_SERVER_URL) at build time
const SERVER_URL =
  import.meta.env.VITE_SERVER_URL || import.meta.env.REACT_APP_SERVER_URL || 'http://localhost:5000';
export const API_URL = `${SERVER_URL}/api`;
// The socket sends the current JWT on every (re)connect, so the server can put this
// client in its private room for wallet notifications. Anonymous sockets still get prices.
export const socket = io(SERVER_URL, {
  autoConnect: true,
  auth: (cb) => cb({ token: localStorage.getItem('aetherium_token') })
});
const reconnectSocket = () => {
  socket.disconnect();
  socket.connect();
};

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

  // Recently mined blocks across the whole network (live feed)
  const [networkBlocks, setNetworkBlocks] = useState([]);
  // Bumped whenever the wallet changes from outside this tab (e.g. incoming transfer),
  // so pages showing transactions know to refetch.
  const [walletVersion, setWalletVersion] = useState(0);

  const logout = useCallback(() => {
    applyToken(null);
    setUser(null);
    setToken(null);
    localStorage.removeItem('aetherium_user');
    localStorage.removeItem('aetherium_token');
    reconnectSocket();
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

  // Seed the network feed with the latest mined blocks from the public ledger
  useEffect(() => {
    if (!token) return;
    axios
      .get(`${API_URL}/transactions/ledger/recent`)
      .then((res) =>
        setNetworkBlocks(
          res.data
            .filter((t) => t.type === 'mine')
            .map((t) => ({ blockHeight: t.blockHeight, miner: null, reward: t.amount, txHash: t.txHash, time: t.date }))
        )
      )
      .catch(() => {});
  }, [token]);

  // Live wallet + network events
  useEffect(() => {
    const onReceived = (e) => {
      toast.success(`Received ${e.amount} ATH from @${e.from}`, { icon: '💸', duration: 5000 });
      refreshUserData();
      setWalletVersion((v) => v + 1);
    };
    const onBlock = (b) => setNetworkBlocks((prev) => [b, ...prev.filter((x) => x.txHash !== b.txHash)].slice(0, 12));
    socket.on('wallet:received', onReceived);
    socket.on('network:block', onBlock);
    return () => {
      socket.off('wallet:received', onReceived);
      socket.off('network:block', onBlock);
    };
  }, [refreshUserData]);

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
    reconnectSocket(); // re-authenticate the socket with the new token
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, refreshUserData, marketStats, setUser, networkBlocks, walletVersion }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
