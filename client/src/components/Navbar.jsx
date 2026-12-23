import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Cpu,
  Pickaxe,
  ShoppingBag,
  Send,
  History,
  Trophy,
  Layers,
  LogOut,
  LayoutDashboard,
  Menu,
  X,
  TrendingUp,
  TrendingDown
} from 'lucide-react';
import { formatATH } from '../utils/format';

const LINKS = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/mine', icon: Pickaxe, label: 'Mining' },
  { to: '/buy', icon: ShoppingBag, label: 'Buy' },
  { to: '/transfer', icon: Send, label: 'Transfer' },
  { to: '/stake', icon: Layers, label: 'Staking' },
  { to: '/history', icon: History, label: 'Ledger' },
  { to: '/leaderboard', icon: Trophy, label: 'Leaderboard' }
];

export default function Navbar() {
  const { user, logout, marketStats } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  // Close the mobile drawer whenever the route changes.
  useEffect(() => setOpen(false), [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const history = marketStats.history || [];
  const open1h = history[0]?.price || marketStats.price;
  const change = open1h ? ((marketStats.price - open1h) / open1h) * 100 : 0;
  const up = change >= 0;

  return (
    <nav className="navbar">
      <Link to="/dashboard" className="brand-wrapper">
        <div className="crystal-crest">
          <Cpu size={22} />
        </div>
        <div>
          <div className="brand-title">AETHERIUM</div>
          <div className="brand-badge">PROTOCOL // V2.4</div>
        </div>
      </Link>

      {user ? (
        <>
          <div className={`nav-menu ${open ? 'open' : ''}`}>
            {LINKS.map(({ to, icon: Icon, label }) => (
              <NavLink key={to} to={to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <Icon size={16} /> {label}
              </NavLink>
            ))}
            <button onClick={handleLogout} className="nav-link nav-logout-mobile">
              <LogOut size={16} /> Sign out
            </button>
          </div>

          <div className="nav-right">
            <div className="ticker" title="ATH/USD, change over the last hour">
              <span className="live-dot" />
              <span className="hide-sm ticker-label" style={{ color: '#94a3b8' }}>ATH</span>
              <span className="mono" style={{ fontWeight: 700, color: '#e2e8f0' }}>
                ${marketStats.price.toFixed(4)}
              </span>
              <span className={`change ${up ? 'up' : 'down'}`}>
                {up ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                {up ? '+' : ''}{change.toFixed(2)}%
              </span>
            </div>

            <Link to="/dashboard" className="balance-pill hide-sm" title="Available balance">
              <span className="mono">{formatATH(user.balance, 2)}</span> ATH
            </Link>

            <button onClick={handleLogout} className="btn-aether btn-ghost btn-icon hide-sm" title="Sign out" aria-label="Sign out">
              <LogOut size={16} />
            </button>

            <button
              className="btn-aether btn-ghost btn-icon nav-toggle"
              onClick={() => setOpen((o) => !o)}
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </>
      ) : (
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Link to="/login" className="btn-aether btn-ghost btn-sm">
            Sign In
          </Link>
          <Link to="/signup" className="btn-aether btn-crystal btn-sm">
            Get Started
          </Link>
        </div>
      )}
    </nav>
  );
}
