import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth, API_URL } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { shortAddress, timeAgo } from '../utils/format';
import { 
  Pickaxe, 
  Terminal, 
  Zap, 
  CheckCircle2, 
  Cpu, 
  Gauge, 
  Activity, 
  Layers 
} from 'lucide-react';

export default function MineCoin() {
  const { user, refreshUserData, networkBlocks } = useAuth();
  const [mining, setMining] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [hashOutput, setHashOutput] = useState('0000000000000000000000000000000000000000000000000000000000000000');
  const [difficulty, setDifficulty] = useState('0000');
  const [lastReward, setLastReward] = useState(null);
  const [hashRate, setHashRate] = useState('0 H/s');
  const [rigHeat, setRigHeat] = useState(42);
  const [blocksSolvedCount, setBlocksSolvedCount] = useState(0);
  const [sessionEarned, setSessionEarned] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [solved, setSolved] = useState(false);
  const [autoMine, setAutoMine] = useState(false);
  const stopRef = useRef(false);
  const autoRef = useRef(false);
  const workerRef = useRef(null);

  useEffect(() => {
    autoRef.current = autoMine;
  }, [autoMine]);

  // Stop the hashing loop if the user navigates away mid-block.
  useEffect(() => () => {
    stopRef.current = true;
    workerRef.current?.terminate();
  }, []);

  useEffect(() => {
    let heatInterval;
    if (mining) {
      heatInterval = setInterval(() => {
        setRigHeat(prev => Math.min(84, prev + Math.floor(Math.random() * 3) + 1));
      }, 300);
    } else {
      heatInterval = setInterval(() => {
        setRigHeat(prev => Math.max(38, prev - 2));
      }, 500);
    }
    return () => clearInterval(heatInterval);
  }, [mining]);

  // Real SHA-256 proof-of-work. The server issues a random seed; a Web Worker searches for a
  // nonce where SHA-256(seed + nonce) starts with `difficulty` hex zeros (off the main thread,
  // so the page stays smooth), then the server re-verifies the hash before paying out.
  const formatRate = (hps) =>
    hps >= 1e6 ? `${(hps / 1e6).toFixed(2)} MH/s` : hps >= 1e3 ? `${(hps / 1e3).toFixed(2)} kH/s` : `${hps.toFixed(0)} H/s`;

  const killWorker = () => {
    workerRef.current?.terminate();
    workerRef.current = null;
  };

  // Resolves with { nonce, hash } or null if mining was stopped.
  const searchNonce = (seed, difficulty) =>
    new Promise((resolve, reject) => {
      killWorker();
      const worker = new Worker(new URL('../workers/miner.worker.js', import.meta.url), { type: 'module' });
      workerRef.current = worker;
      worker.onmessage = ({ data }) => {
        if (data.type === 'error') {
          killWorker();
          reject(new Error(data.message));
          return;
        }
        setNonce(data.nonce);
        setAttempts(data.hashes);
        setHashOutput(data.hash);
        setHashRate(formatRate(data.rate));
        if (data.type === 'found') {
          killWorker();
          resolve({ nonce: data.nonce, hash: data.hash });
        }
      };
      worker.onerror = (e) => {
        killWorker();
        reject(new Error(e.message || 'Miner crashed'));
      };
      worker.postMessage({ seed, difficulty });
      // Stopping terminates the worker; resolve null so the caller can clean up
      worker.stop = () => resolve(null);
    });

  const startMiningSimulation = async () => {
    if (!user?._id) {
      toast.error('Connect your wallet first');
      return;
    }

    stopRef.current = false;
    setMining(true);
    setSolved(false);
    setLastReward(null);
    setAttempts(0);

    try {
      const { data: template } = await axios.get(`${API_URL}/wallet/mine/challenge`);
      setDifficulty('0'.repeat(template.difficulty));
      if (stopRef.current) throw Object.assign(new Error('stopped'), { stopped: true });

      const found = await searchNonce(template.seed, template.difficulty);
      if (!found) {
        setMining(false);
        setHashRate('0 H/s');
        return;
      }
      await completeMining(template.challenge, found);
    } catch (err) {
      setMining(false);
      setHashRate('0 H/s');
      if (!err.stopped) toast.error(err.response?.data?.message || err.message || 'Mining failed');
    }
  };

  const completeMining = async (challenge, solution) => {
    const res = await axios.post(`${API_URL}/wallet/mine`, {
      challenge,
      nonce: solution.nonce
    });

    setMining(false);
    setSolved(true);
    setHashRate('0 H/s');
    setLastReward(res.data.reward);
    setBlocksSolvedCount((prev) => prev + 1);
    setSessionEarned((prev) => prev + res.data.reward);
    toast.success(res.data.message || `Block confirmed! +${res.data.reward} ATH awarded.`);
    refreshUserData();

    // Auto-mine: queue the next block after a short pause so the result is visible.
    if (autoRef.current && !stopRef.current) {
      setTimeout(() => {
        if (autoRef.current && !stopRef.current) startMiningSimulation();
      }, 1200);
    }
  };

  const stopMining = () => {
    stopRef.current = true;
    setAutoMine(false);
    const w = workerRef.current;
    killWorker();
    w?.stop?.();
  };

  return (
    <div style={{ maxWidth: '920px', margin: '0 auto' }}>
      {/* Title */}
      <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5rem',
          background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.25), rgba(217, 119, 6, 0.15))',
          border: '1px solid rgba(245, 158, 11, 0.45)',
          color: '#fbbf24',
          padding: '0.4rem 1.2rem',
          borderRadius: '9999px',
          fontSize: '0.82rem',
          fontWeight: 800,
          marginBottom: '0.8rem'
        }}>
          <Cpu size={16} /> PROOF-OF-WORK MINING ENGINE
        </div>
        <h1 style={{ fontSize: '2.7rem', fontWeight: 900, letterSpacing: '-0.02em' }}>
          Cryptographic Mining Terminal
        </h1>
        <p style={{ color: '#94a3b8', fontSize: '0.98rem', marginTop: '0.4rem' }}>
          Browser-based SHA-256 Proof-of-Work node, verified by the server. Discover valid nonces to confirm blocks and earn block rewards.
        </p>
      </div>

      {/* Hardware Telemetry HUD */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.2rem', marginBottom: '1.8rem' }}>
        <div className="aether-card" style={{ padding: '1.2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#06b6d4', fontSize: '0.8rem', fontWeight: 700 }}>
            <Activity size={16} /> HASHRATE
          </div>
          <div style={{ fontSize: '1.6rem', fontWeight: 900, fontFamily: 'var(--font-code)', color: '#fff', marginTop: '0.4rem' }}>
            {hashRate}
          </div>
        </div>

        <div className="aether-card" style={{ padding: '1.2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: rigHeat > 75 ? '#f43f5e' : '#fbbf24', fontSize: '0.8rem', fontWeight: 700 }}>
            <Gauge size={16} /> TEMPERATURE
          </div>
          <div style={{ fontSize: '1.6rem', fontWeight: 900, fontFamily: 'var(--font-code)', color: rigHeat > 75 ? '#f43f5e' : '#fff', marginTop: '0.4rem' }}>
            {rigHeat}°C
          </div>
        </div>

        <div className="aether-card" style={{ padding: '1.2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#a855f7', fontSize: '0.8rem', fontWeight: 700 }}>
            <Cpu size={16} /> TARGET DIFFICULTY
          </div>
          <div style={{ fontSize: '1.6rem', fontWeight: 900, fontFamily: 'var(--font-code)', color: '#38bdf8', marginTop: '0.4rem' }}>
            {difficulty}*
          </div>
        </div>

        <div className="aether-card" style={{ padding: '1.2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#10b981', fontSize: '0.8rem', fontWeight: 700 }}>
            <Layers size={16} /> BLOCKS MINED
          </div>
          <div style={{ fontSize: '1.6rem', fontWeight: 900, fontFamily: 'var(--font-code)', color: '#fff', marginTop: '0.4rem' }}>
            {blocksSolvedCount}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#34d399', marginTop: '0.2rem', fontFamily: 'var(--font-code)' }}>
            +{sessionEarned} ATH this session
          </div>
        </div>
      </div>

      {/* Mining Rig Terminal */}
      <div className={`rig-container ${mining ? 'active-mining' : ''}`} style={{ marginBottom: '2.2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.6rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
            <Terminal size={22} color="#06b6d4" />
            <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#94a3b8' }}>NODE STATUS:</span>
            <span className={`pill-badge ${mining ? 'pill-gold' : 'pill-green'}`}>
              {mining ? 'COMPUTING HASHES...' : 'IDLE / READY'}
            </span>
          </div>

          <div style={{ display: 'flex', gap: '1.5rem', fontFamily: 'var(--font-code)', fontSize: '0.88rem' }}>
            <div>
              <span style={{ color: '#64748b' }}>ALGORITHM: </span>
              <span style={{ color: '#c084fc', fontWeight: 800 }}>SHA-256</span>
            </div>
            <div>
              <span style={{ color: '#64748b' }}>REWARD: </span>
              <span style={{ color: '#34d399', fontWeight: 800 }}>5.00 ATH</span>
            </div>
          </div>
        </div>

        {/* Live hash console */}
        <div className="hash-terminal">
          <div style={{ color: '#64748b', fontSize: '0.78rem', marginBottom: '0.6rem' }}>
            // REAL-TIME BLOCK HASH CANDIDATE STREAM:
          </div>
          <div style={{ 
            color: mining ? '#38bdf8' : '#34d399', 
            fontWeight: 800, 
            letterSpacing: '0.05em',
            lineHeight: 1.6
          }}>
            {solved ? (
              <>
                <span style={{ color: '#34d399', textShadow: '0 0 12px rgba(52, 211, 153, 0.7)' }}>
                  {hashOutput.slice(0, difficulty.length)}
                </span>
                <span style={{ color: '#cbd5e1' }}>{hashOutput.slice(difficulty.length)}</span>
              </>
            ) : (
              hashOutput
            )}
          </div>

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: '1.6rem',
            paddingTop: '1.2rem',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            color: '#94a3b8',
            fontSize: '0.88rem'
          }}>
            <span>{solved ? 'Winning' : 'Current'} Nonce: <strong style={{ color: '#fff' }}>{nonce.toLocaleString()}</strong></span>
            <span>Hashes Tried: <strong style={{ color: '#fff', fontFamily: 'var(--font-code)' }}>{attempts.toLocaleString()}</strong></span>
            <span>Block Reward: <strong style={{ color: '#34d399', fontFamily: 'var(--font-code)' }}>+5.00 ATH</strong></span>
          </div>
        </div>

        {lastReward && (
          <div style={{
            marginTop: '1.6rem',
            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(6, 182, 212, 0.15))',
            border: '1px solid rgba(16, 185, 129, 0.45)',
            borderRadius: '16px',
            padding: '1.2rem 1.6rem',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            color: '#34d399'
          }}>
            <CheckCircle2 size={28} />
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>Block Confirmed by Network Consensus</div>
              <div style={{ fontSize: '0.88rem', color: '#cbd5e1' }}>
                +{lastReward} ATH tokens transferred directly to your wallet address.
              </div>
            </div>
          </div>
        )}

        <div style={{ marginTop: '2.2rem', textAlign: 'center' }}>
          <button
            onClick={mining ? stopMining : startMiningSimulation}
            className={`btn-aether ${mining ? 'btn-danger' : 'btn-crystal'}`}
            style={{ minWidth: '260px', padding: '1.1rem 2.5rem', fontSize: '1.1rem', borderRadius: '9999px' }}
          >
            {mining ? (
              <><Activity size={22} className="spin" /> Stop Mining</>
            ) : (
              <><Pickaxe size={22} /> {blocksSolvedCount ? 'Mine Next Block' : 'Start Mining'}</>
            )}
          </button>
          <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'center' }}>
            <label className="switch" title="Automatically start the next block after each confirmation">
              <input type="checkbox" checked={autoMine} onChange={(e) => setAutoMine(e.target.checked)} />
              <span className="track" />
              Auto-mine continuous blocks
            </label>
          </div>
        </div>
      </div>

      {/* Live network feed */}
      <div className="aether-card static" style={{ marginBottom: '2rem' }}>
        <div className="card-head">
          <div>
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <span className="live-dot" /> Network Blocks
            </h3>
            <p className="card-sub">Blocks confirmed by every miner on the network, live</p>
          </div>
          <span className="pill-badge pill-gold">{networkBlocks.length ? `#${networkBlocks[0].blockHeight ?? '—'} latest` : 'waiting'}</span>
        </div>
        {networkBlocks.length === 0 ? (
          <div className="empty-state" style={{ padding: '1.5rem' }}>No blocks yet. Be the first to mine one!</div>
        ) : (
          <div className="block-feed">
            {networkBlocks.slice(0, 8).map((b) => {
              const mine = b.miner && b.miner === user?.username;
              return (
                <div key={b.txHash} className={`block-row ${mine ? 'mine' : ''}`}>
                  <div className="block-height mono">#{b.blockHeight ?? '—'}</div>
                  <div style={{ minWidth: 0 }}>
                    <div className="mono block-hash" title={b.txHash}>
                      <span style={{ color: '#34d399' }}>{b.txHash.slice(2, 6)}</span>
                      {shortAddress(b.txHash, 12, 8).slice(6)}
                    </div>
                    <div className="block-meta">
                      {b.miner ? <>mined by <strong>{mine ? 'you' : `@${b.miner}`}</strong></> : 'mined'} · {timeAgo(b.time)}
                    </div>
                  </div>
                  <div className="mono" style={{ color: '#fbbf24', fontWeight: 800, whiteSpace: 'nowrap' }}>+{b.reward} ATH</div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Information Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.4rem' }}>
        <div className="aether-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', color: '#38bdf8', marginBottom: '0.7rem' }}>
            <Zap size={22} />
            <h4 style={{ fontWeight: 800, fontSize: '1.05rem' }}>Proof-of-Work Verification</h4>
          </div>
          <p style={{ fontSize: '0.86rem', color: '#94a3b8', lineHeight: '1.6' }}>
            A Web Worker hashes the server's seed with incrementing nonces until SHA-256(seed + nonce) starts with the required zeros. The server then re-hashes it to verify before paying out.
          </p>
        </div>

        <div className="aether-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', color: '#fbbf24', marginBottom: '0.7rem' }}>
            <Cpu size={22} />
            <h4 style={{ fontWeight: 800, fontSize: '1.05rem' }}>Incentive Structure</h4>
          </div>
          <p style={{ fontSize: '0.86rem', color: '#94a3b8', lineHeight: '1.6' }}>
            Valid blocks reward the miner with newly minted ATH tokens. Funds become immediately available in your wallet for transfers or staking.
          </p>
        </div>
      </div>
    </div>
  );
}
