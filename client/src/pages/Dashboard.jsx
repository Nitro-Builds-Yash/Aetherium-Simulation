import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  Cpu,
  TrendingUp,
  TrendingDown,
  Pickaxe,
  ShoppingBag,
  Send,
  Layers,
  Copy,
  Check,
  Wallet,
  Zap,
  ArrowRight,
  PieChart
} from 'lucide-react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler
} from 'chart.js';
import { useAuth, API_URL } from '../context/AuthContext';
import TxTable from '../components/TxTable';
import { formatATH, formatUSD, shortAddress } from '../utils/format';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler);

// Window sizes in minutes; the oracle keeps one hour of history.
const TIMEFRAMES = [
  { key: '5M', minutes: 5 },
  { key: '15M', minutes: 15 },
  { key: '30M', minutes: 30 },
  { key: '1H', minutes: 60 }
];

const QUICK_ACTIONS = [
  { to: '/mine', icon: Pickaxe, title: 'Mine Blocks', sub: 'SHA-256 PoW rig', color: '#fbbf24' },
  { to: '/buy', icon: ShoppingBag, title: 'Buy Tokens', sub: 'Fiat gateway', color: '#10b981' },
  { to: '/transfer', icon: Send, title: 'P2P Transfer', sub: 'Send by name or 0x', color: '#00f2fe' },
  { to: '/stake', icon: Layers, title: 'Staking Vault', sub: '8.5% APY pool', color: '#a855f7' }
];

const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

export default function Dashboard() {
  const { user, marketStats, refreshUserData, walletVersion } = useAuth();
  const [copied, setCopied] = useState(false);
  const [recentTx, setRecentTx] = useState([]);
  const [txLoading, setTxLoading] = useState(true);
  const [timeframe, setTimeframe] = useState('15M');
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!user?._id) return;
    refreshUserData();
    axios
      .get(`${API_URL}/transactions`)
      .then((res) => setRecentTx(res.data.slice(0, 6)))
      .catch((err) => console.warn('Could not load recent txs:', err.message))
      .finally(() => setTxLoading(false));
  }, [user?._id, walletVersion]);

  // Re-render every second so accrued staking yield ticks up live.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const copyWallet = () => {
    if (!user?.walletAddress) return;
    navigator.clipboard?.writeText(user.walletAddress);
    setCopied(true);
    toast.success('Wallet address copied');
    setTimeout(() => setCopied(false), 2000);
  };

  const price = marketStats?.price || 0;
  const balance = user?.balance || 0;
  const staked = user?.stakedAmount || 0;
  const apy = user?.stakingApy ?? 0.085;
  const accrued =
    staked > 0 && user?.lastStakedAt ? staked * apy * (Math.max(0, now - new Date(user.lastStakedAt)) / YEAR_MS) : 0;
  const totalAth = balance + staked + accrued;
  const stakedShare = totalAth > 0 ? ((staked + accrued) / totalAth) * 100 : 0;

  // Slice history to the selected window and compute its change.
  const windowed = useMemo(() => {
    const tf = TIMEFRAMES.find((t) => t.key === timeframe);
    const cutoff = Date.now() - tf.minutes * 60 * 1000;
    return (marketStats.history || []).filter((p) => p.t >= cutoff);
  }, [marketStats.history, timeframe]);

  const first = windowed[0]?.price || price;
  const changePct = first ? ((price - first) / first) * 100 : 0;
  const up = changePct >= 0;
  const lineColor = up ? '#10b981' : '#f43f5e';

  const chartData = {
    labels: windowed.map((p) =>
      new Date(p.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: timeframe === '5M' ? '2-digit' : undefined })
    ),
    datasets: [
      {
        fill: true,
        label: 'ATH / USD',
        data: windowed.map((p) => p.price),
        borderColor: lineColor,
        borderWidth: 2,
        backgroundColor: (context) => {
          const { ctx, chartArea } = context.chart;
          if (!chartArea) return 'transparent';
          const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
          gradient.addColorStop(0, up ? 'rgba(16, 185, 129, 0.28)' : 'rgba(244, 63, 94, 0.28)');
          gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
          return gradient;
        },
        tension: 0.3,
        pointRadius: 0,
        pointHoverRadius: 5,
        pointHoverBackgroundColor: lineColor
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 300 },
    interaction: { mode: 'index', intersect: false },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#64748b', maxTicksLimit: 6, maxRotation: 0, font: { family: 'JetBrains Mono', size: 10 } }
      },
      y: {
        grid: { color: 'rgba(255, 255, 255, 0.04)' },
        ticks: { color: '#64748b', font: { family: 'JetBrains Mono', size: 10 }, callback: (v) => `$${v.toFixed(3)}` }
      }
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#0d111a',
        titleColor: '#94a3b8',
        bodyColor: '#f8fafc',
        borderColor: 'rgba(255, 255, 255, 0.1)',
        borderWidth: 1,
        padding: 10,
        cornerRadius: 8,
        displayColors: false,
        callbacks: { label: (ctx) => `$${ctx.parsed.y.toFixed(4)}` }
      }
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="aether-card hero-card">
        <div style={{ flex: '1 1 340px' }}>
          <div className="status-chip">
            <span className="live-dot" /> SIMULATION TESTNET · ONLINE
          </div>
          <h1 className="page-title" style={{ marginTop: '0.8rem' }}>
            Welcome back, <span className="gradient-text">{user?.username}</span>
          </h1>
          <p className="page-subtitle">Your portfolio, live market and recent activity at a glance.</p>
        </div>

        <div className="wallet-chip">
          <div>
            <div className="micro-label">Wallet address</div>
            <div className="mono" style={{ fontWeight: 700, marginTop: '0.3rem' }} title={user?.walletAddress}>
              {user?.walletAddress ? shortAddress(user.walletAddress, 10, 6) : 'Generating…'}
            </div>
          </div>
          <button onClick={copyWallet} className="btn-aether btn-ghost btn-icon" aria-label="Copy wallet address">
            {copied ? <Check size={18} color="#10b981" /> : <Copy size={18} />}
          </button>
        </div>
      </div>

      {/* Metrics */}
      <div className="stats-grid">
        <div className="stat-box stat-highlight">
          <div className="stat-box-label">
            <PieChart size={16} color="#c084fc" /> Portfolio Value
          </div>
          <div className="stat-box-value">{formatUSD(totalAth * price)}</div>
          <div className="stat-foot">
            {formatATH(totalAth)} ATH total
            <div className="alloc-bar" title={`${stakedShare.toFixed(1)}% staked`}>
              <span style={{ width: `${100 - stakedShare}%`, background: '#00f2fe' }} />
              <span style={{ width: `${stakedShare}%`, background: '#a855f7' }} />
            </div>
            <div className="alloc-legend">
              <span><i style={{ background: '#00f2fe' }} /> Wallet</span>
              <span><i style={{ background: '#a855f7' }} /> Staked {stakedShare.toFixed(0)}%</span>
            </div>
          </div>
        </div>

        <div className="stat-box">
          <div className="stat-box-label">
            <Wallet size={16} color="#00f2fe" /> Available Balance
          </div>
          <div className="stat-box-value">
            {formatATH(balance)} <span className="unit">ATH</span>
          </div>
          <div className="stat-foot mono">≈ {formatUSD(balance * price)}</div>
        </div>

        <div className="stat-box">
          <div className="stat-box-label">
            <Layers size={16} color="#a855f7" /> Staked
          </div>
          <div className="stat-box-value">
            {formatATH(staked)} <span className="unit">ATH</span>
          </div>
          <div className="stat-foot">
            Accruing <span className="mono" style={{ color: '#34d399', fontWeight: 700 }}>+{accrued.toFixed(8)}</span> at{' '}
            {(apy * 100).toFixed(1)}% APY
          </div>
        </div>

        <div className="stat-box">
          <div className="stat-box-label">
            <Zap size={16} color="#4facfe" /> ATH Price
          </div>
          <div className="stat-box-value mono">${price.toFixed(4)}</div>
          <div className="stat-foot">
            <span className={`change ${up ? 'up' : 'down'}`}>
              {up ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              {up ? '+' : ''}
              {changePct.toFixed(2)}%
            </span>{' '}
            past {timeframe.toLowerCase().replace('m', ' min').replace('1h', '1 hour')}
          </div>
        </div>
      </div>

      {/* Chart & quick actions */}
      <div className="two-col">
        <div className="aether-card">
          <div className="card-head">
            <div>
              <h3 className="card-title">ATH / USD</h3>
              <p className="card-sub">Live oracle feed · updates every 8s</p>
            </div>
            <div className="segmented segmented-sm" role="tablist" aria-label="Chart timeframe">
              {TIMEFRAMES.map((t) => (
                <button
                  key={t.key}
                  role="tab"
                  aria-selected={timeframe === t.key}
                  className={timeframe === t.key ? 'active' : ''}
                  onClick={() => setTimeframe(t.key)}
                >
                  {t.key}
                </button>
              ))}
            </div>
          </div>
          <div style={{ height: 260 }}>
            {windowed.length > 1 ? (
              <Line data={chartData} options={chartOptions} />
            ) : (
              <div className="empty-state">Waiting for price data…</div>
            )}
          </div>
        </div>

        <div className="aether-card">
          <div className="card-head">
            <div>
              <h3 className="card-title">Quick Actions</h3>
              <p className="card-sub">Jump straight into the network</p>
            </div>
          </div>
          <div className="action-grid">
            {QUICK_ACTIONS.map(({ to, icon: Icon, title, sub, color }) => (
              <Link key={to} to={to} className="action-tile">
                <div className="action-icon" style={{ color, background: `${color}22` }}>
                  <Icon size={22} />
                </div>
                <div className="action-title">{title}</div>
                <div className="action-sub">{sub}</div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Recent activity */}
      <div className="aether-card">
        <div className="card-head">
          <div>
            <h3 className="card-title">Recent Activity</h3>
            <p className="card-sub">Latest ledger entries for this wallet</p>
          </div>
          <Link to="/history" className="btn-aether btn-ghost btn-sm">
            View all <ArrowRight size={14} />
          </Link>
        </div>
        {txLoading ? (
          <div className="skeleton-list">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="skeleton-row" />
            ))}
          </div>
        ) : (
          <TxTable transactions={recentTx} emptyMessage={<>No transactions yet. <Link to="/mine">Mine your first block <Cpu size={13} /></Link></>} />
        )}
      </div>
    </div>
  );
}
