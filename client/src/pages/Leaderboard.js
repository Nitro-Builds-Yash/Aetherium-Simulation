import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { API_URL, useAuth } from '../context/AuthContext';
import { Trophy, Medal, Crown, RefreshCw } from 'lucide-react';
import { formatATH, formatUSD, shortAddress } from '../utils/format';

const RankIcon = ({ idx }) =>
  idx === 0 ? <Crown size={22} color="#fbbf24" /> :
  idx === 1 ? <Medal size={22} color="#e2e8f0" /> :
  idx === 2 ? <Medal size={22} color="#f97316" /> :
  <span style={{ color: '#64748b' }}>#{idx + 1}</span>;

export default function Leaderboard() {
  const { user, marketStats } = useAuth();
  const [data, setData] = useState({ top: [], me: null, totalUsers: 0 });
  const [loading, setLoading] = useState(true);

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_URL}/wallet/leaderboard`);
      // Supports the older array response too
      setData(Array.isArray(res.data) ? { top: res.data, me: null, totalUsers: res.data.length } : res.data);
    } catch (err) {
      console.error('Failed to load leaderboard', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const { top, me, totalUsers } = data;
  const inTop = top.some((m) => m._id === user?._id);
  const leaderTotal = top[0]?.totalHoldings || 0;

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto' }}>
      <div className="page-header" style={{ textAlign: 'center' }}>
        <div
          style={{
            width: 60, height: 60, margin: '0 auto 1.1rem', borderRadius: 20,
            background: 'linear-gradient(135deg, #fbbf24, #d97706)', display: 'flex',
            alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 30px rgba(245, 158, 11, 0.4)'
          }}
        >
          <Trophy size={30} color="#fff" />
        </div>
        <h1 className="page-title">Top Holders</h1>
        <p className="page-subtitle">Ranked by total holdings (wallet + staked) across {totalUsers || '…'} wallets</p>
      </div>

      {me && (
        <div className="aether-card static my-rank">
          <div>
            <div className="micro-label">Your rank</div>
            <div className="mono" style={{ fontSize: '1.8rem', fontWeight: 800, marginTop: '0.2rem' }}>
              #{me.rank} <span style={{ fontSize: '0.9rem', color: '#94a3b8' }}>of {totalUsers}</span>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="mono" style={{ fontWeight: 800, color: '#34d399' }}>{formatATH(me.totalHoldings)} ATH</div>
            <div style={{ fontSize: '0.82rem', color: '#94a3b8', marginTop: '0.2rem' }}>
              {me.rank === 1
                ? "You're leading the network 👑"
                : <>
                    {formatATH(Math.max(0, leaderTotal - me.totalHoldings), 2)} ATH behind #1 · <Link to="/mine">mine more</Link>
                  </>}
            </div>
          </div>
        </div>
      )}

      <div className="aether-card static" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="card-head" style={{ padding: '1.1rem 1.4rem 0', marginBottom: '0.8rem' }}>
          <h3 className="card-title">Top 10</h3>
          <button className="btn-aether btn-ghost btn-icon" onClick={fetchLeaderboard} aria-label="Refresh leaderboard">
            <RefreshCw size={16} className={loading ? 'spin' : ''} />
          </button>
        </div>
        {loading && !top.length ? (
          <div className="skeleton-list">
            {Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton-row" />)}
          </div>
        ) : top.length === 0 ? (
          <div className="empty-state">No registered users yet.</div>
        ) : (
          <div className="custom-table-container" style={{ border: 'none', borderRadius: 0 }}>
            <table className="custom-table">
              <thead>
                <tr>
                  <th style={{ width: 70 }}>Rank</th>
                  <th>User</th>
                  <th className="hide-sm">Wallet</th>
                  <th className="hide-sm">Staked</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {top.map((m, idx) => {
                  const total = m.totalHoldings ?? (m.balance || 0) + (m.stakedAmount || 0);
                  const isMe = m._id === user?._id;
                  return (
                    <tr key={m._id || idx} className={isMe ? 'me' : ''}>
                      <td style={{ fontWeight: 900 }}><RankIcon idx={idx} /></td>
                      <td style={{ fontWeight: 800, color: idx < 3 ? '#c084fc' : '#f8fafc' }}>
                        {m.username}
                        {isMe && <span className="pill-badge pill-cyan you-badge">YOU</span>}
                      </td>
                      <td className="hide-sm mono" style={{ fontSize: '0.85rem', color: '#64748b' }}>{shortAddress(m.walletAddress)}</td>
                      <td className="hide-sm mono" style={{ color: '#c084fc', fontWeight: 700 }}>{formatATH(m.stakedAmount)}</td>
                      <td>
                        <div className="mono" style={{ fontWeight: 900, color: '#34d399' }}>{formatATH(total)} ATH</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{formatUSD(total * marketStats.price)}</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {me && !inTop && <p className="input-hint" style={{ justifyContent: 'center', marginTop: '1rem' }}>You're not in the top 10 yet. Keep mining!</p>}
    </div>
  );
}
