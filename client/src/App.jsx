import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Toaster } from 'react-hot-toast';

import Navbar from './components/Navbar';
// Pages are loaded on demand, so e.g. Chart.js is only downloaded when the dashboard opens
const Login = lazy(() => import('./pages/Login'));
const Signup = lazy(() => import('./pages/Signup'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const MineCoin = lazy(() => import('./pages/MineCoin'));
const BuyCoin = lazy(() => import('./pages/BuyCoin'));
const TransferCoin = lazy(() => import('./pages/TransferCoin'));
const StakingVault = lazy(() => import('./pages/StakingVault'));
const TransactionHistory = lazy(() => import('./pages/TransactionHistory'));
const Leaderboard = lazy(() => import('./pages/Leaderboard'));

const PageLoader = () => (
  <div className="skeleton-list" aria-busy="true" aria-label="Loading page">
    {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton-row" />)}
  </div>
);

// Protected Route Wrapper
const ProtectedRoute = ({ children }) => {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return children;
};

// Login/signup are pointless when already signed in.
const PublicOnlyRoute = ({ children }) => {
  const { user } = useAuth();
  return user ? <Navigate to="/dashboard" replace /> : children;
};

const NotFound = () => (
  <div className="aether-card static notfound">
    <div className="mono" style={{ fontSize: '3.5rem', fontWeight: 800, color: '#38bdf8' }}>404</div>
    <h2 style={{ margin: '0.5rem 0' }}>Block not found</h2>
    <p className="page-subtitle" style={{ marginBottom: '1.5rem' }}>This page doesn't exist on the Aetherium chain.</p>
    <Link to="/dashboard" className="btn-aether btn-crystal">Back to dashboard</Link>
  </div>
);

function AppRoutes() {
  return (
    <div className="app-container">
      <Navbar />
      <main className="main-content">
        <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
          <Route path="/signup" element={<PublicOnlyRoute><Signup /></PublicOnlyRoute>} />
          
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } />
          
          <Route path="/mine" element={
            <ProtectedRoute>
              <MineCoin />
            </ProtectedRoute>
          } />
          
          <Route path="/buy" element={
            <ProtectedRoute>
              <BuyCoin />
            </ProtectedRoute>
          } />

          <Route path="/transfer" element={
            <ProtectedRoute>
              <TransferCoin />
            </ProtectedRoute>
          } />

          <Route path="/stake" element={
            <ProtectedRoute>
              <StakingVault />
            </ProtectedRoute>
          } />
          
          <Route path="/history" element={
            <ProtectedRoute>
              <TransactionHistory />
            </ProtectedRoute>
          } />

          <Route path="/leaderboard" element={
            <ProtectedRoute>
              <Leaderboard />
            </ProtectedRoute>
          } />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Toaster 
          position="top-right"
          toastOptions={{
            style: {
              background: '#1e293b',
              color: '#f8fafc',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '10px'
            }
          }}
        />
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}
