import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth, API_URL } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Send, ArrowRight, Wallet, CheckCircle2, AlertCircle, Loader2, ArrowLeft, Clock } from 'lucide-react';
import { formatATH, formatUSD, shortAddress } from '../utils/format';

export default function TransferCoin() {
  const { user, refreshUserData, marketStats } = useAuth();
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [resolved, setResolved] = useState(null); // { username, walletAddress, isSelf } | { error } | null
  const [checking, setChecking] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [recent, setRecent] = useState([]);

  const balance = user?.balance || 0;
  const amountNum = parseFloat(amount);
  const amountError =
    amount === '' ? null : !(amountNum > 0) ? 'Enter an amount above 0' : amountNum > balance ? 'Exceeds your available balance' : null;

  // Recent recipients from the user's own send history
  useEffect(() => {
    axios
      .get(`${API_URL}/transactions`)
      .then((res) => {
        const names = [...new Set(res.data.filter((t) => t.type === 'transfer_send').map((t) => t.counterparty))];
        setRecent(names.slice(0, 5));
      })
      .catch(() => {});
  }, []);

  // Debounced lookup so the user sees who they're paying before sending
  useEffect(() => {
    const q = recipient.trim();
    setResolved(null);
    if (q.length < 3) return;
    setChecking(true);
    const id = setTimeout(async () => {
      try {
        const res = await axios.get(`${API_URL}/wallet/resolve`, { params: { q } });
        setResolved(res.data);
      } catch (err) {
        setResolved({ error: err.response?.data?.message || 'Lookup failed' });
      } finally {
        setChecking(false);
      }
    }, 400);
    return () => clearTimeout(id);
  }, [recipient]);

  const recipientOk = resolved && !resolved.error && !resolved.isSelf;
  const canReview = recipientOk && amountNum > 0 && !amountError;

  const setFraction = (f) => setAmount(String(Math.floor(balance * f * 1e6) / 1e6));

  const submitTransfer = async () => {
    try {
      setLoading(true);
      const res = await axios.post(`${API_URL}/wallet/transfer`, {
        recipientIdentifier: recipient.trim(),
        amount: amountNum
      });
      toast.success(res.data.message || 'Transfer completed');
      setRecipient('');
      setAmount('');
      setReviewing(false);
      refreshUserData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Transfer failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '560px', margin: '1rem auto' }} className="aether-card static">
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <div
          style={{
            width: 60,
            height: 60,
            margin: '0 auto 1.1rem',
            borderRadius: 20,
            background: 'linear-gradient(135deg, #a855f7 0%, #06b6d4 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 10px 30px rgba(168, 85, 247, 0.45)'
          }}
        >
          <Send size={28} color="#fff" />
        </div>
        <h1 className="page-title">P2P Transfer</h1>
        <p className="page-subtitle">Send ATH to any user by username or wallet address. No fees.</p>
      </div>

      <div className="review-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#94a3b8', fontSize: '0.9rem' }}>
          <Wallet size={18} color="#06b6d4" /> Available
        </span>
        <span className="mono" style={{ fontWeight: 800, color: '#38bdf8', fontSize: '1.1rem' }}>
          {formatATH(balance)} ATH
        </span>
      </div>

      {reviewing ? (
        <>
          <h3 className="card-title" style={{ marginBottom: '0.8rem' }}>Review transfer</h3>
          <div className="review-panel">
            <div className="review-row">
              To <strong>@{resolved.username}</strong>
            </div>
            <div className="review-row">
              Address <strong className="mono">{shortAddress(resolved.walletAddress, 10, 8)}</strong>
            </div>
            <div className="review-row">
              Amount <strong className="mono">{formatATH(amountNum, 8)} ATH</strong>
            </div>
            <div className="review-row">
              Value <strong className="mono">≈ {formatUSD(amountNum * marketStats.price)}</strong>
            </div>
            <div className="review-row">
              Network fee <strong className="mono" style={{ color: '#34d399' }}>0 ATH</strong>
            </div>
            <div className="review-row">
              Balance after <strong className="mono">{formatATH(balance - amountNum)} ATH</strong>
            </div>
          </div>
          <p className="input-hint" style={{ marginBottom: '1rem' }}>
            <AlertCircle size={14} /> Transfers are final and can't be reversed.
          </p>
          <div className="btn-row">
            <button className="btn-aether btn-ghost" onClick={() => setReviewing(false)} disabled={loading}>
              <ArrowLeft size={18} /> Edit
            </button>
            <button className="btn-aether btn-crystal" onClick={submitTransfer} disabled={loading}>
              {loading ? <><Loader2 size={18} className="spin" /> Sending…</> : <>Send now <ArrowRight size={18} /></>}
            </button>
          </div>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (canReview) setReviewing(true);
          }}
        >
          <div className="input-group">
            <label className="input-label" htmlFor="recipient">Recipient</label>
            <input
              id="recipient"
              type="text"
              className="form-input"
              placeholder="Username or 0x… address"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              autoComplete="off"
              spellCheck={false}
            />
            {checking ? (
              <div className="input-hint"><Loader2 size={14} className="spin" /> Looking up wallet…</div>
            ) : resolved?.error ? (
              <div className="input-hint err"><AlertCircle size={14} /> {resolved.error}</div>
            ) : resolved?.isSelf ? (
              <div className="input-hint err"><AlertCircle size={14} /> That's your own wallet</div>
            ) : resolved ? (
              <div className="input-hint ok">
                <CheckCircle2 size={14} /> @{resolved.username} · <span className="mono">{shortAddress(resolved.walletAddress)}</span>
              </div>
            ) : null}

            {recent.length > 0 && !recipient && (
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.6rem', alignItems: 'center' }}>
                <span className="input-hint" style={{ marginTop: 0 }}><Clock size={13} /> Recent:</span>
                {recent.map((name) => (
                  <button key={name} type="button" className="pill-badge pill-cyan" style={{ cursor: 'pointer' }} onClick={() => setRecipient(name)}>
                    @{name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="amount">Amount</label>
            <div className="input-wrap">
              <input
                id="amount"
                type="number"
                className="form-input"
                placeholder="0.00"
                min="0"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              <span className="input-addon mono" style={{ pointerEvents: 'none' }}>ATH</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem', gap: '0.5rem', flexWrap: 'wrap' }}>
              <div className={`input-hint ${amountError ? 'err' : ''}`} style={{ marginTop: 0 }}>
                {amountError || (amountNum > 0 ? `≈ ${formatUSD(amountNum * marketStats.price)}` : ' ')}
              </div>
              <div className="segmented segmented-sm">
                {[0.25, 0.5, 1].map((f) => (
                  <button type="button" key={f} onClick={() => setFraction(f)}>
                    {f === 1 ? 'MAX' : `${f * 100}%`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button type="submit" className="btn-aether btn-crystal" style={{ width: '100%', padding: '1rem', marginTop: '0.4rem' }} disabled={!canReview}>
            Review transfer <ArrowRight size={18} />
          </button>
        </form>
      )}
    </div>
  );
}
