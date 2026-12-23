import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth, API_URL } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { UserPlus, ArrowRight, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import PasswordInput from '../components/PasswordInput';

// Mirrors the server's validation rules so problems show before submitting.
const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;
function passwordStrength(pw) {
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return Math.min(score, 4);
}
const STRENGTH = [
  { label: 'Too short', color: '#f43f5e' },
  { label: 'Weak', color: '#f97316' },
  { label: 'Fair', color: '#fbbf24' },
  { label: 'Good', color: '#34d399' },
  { label: 'Strong', color: '#10b981' }
];

const Hint = ({ ok, children }) => (
  <div className={`input-hint ${ok ? 'ok' : 'err'}`}>
    {ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />} {children}
  </div>
);

export default function Signup() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const usernameOk = USERNAME_RE.test(username);
  const passwordOk = password.length >= 6;
  const matchOk = password === confirmPassword;
  const strength = passwordStrength(password);
  const formOk = usernameOk && passwordOk && matchOk;

  const handleSignup = async (e) => {
    e.preventDefault();
    if (!formOk) {
      toast.error('Please fix the highlighted fields');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    try {
      setLoading(true);
      const res = await axios.post(`${API_URL}/auth/signup`, { username, password });
      login(res.data.user, res.data.token);
      toast.success('Account created! 100 ATH welcome bonus credited');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '460px', margin: '2.5rem auto' }} className="aether-card static">
      <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
        <div style={{
          width: 64,
          height: 64,
          margin: '0 auto 1.2rem',
          borderRadius: 22,
          background: 'linear-gradient(135deg, #10b981 0%, #06b6d4 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 12px 35px rgba(16, 185, 129, 0.45)'
        }}>
          <UserPlus size={34} color="#fff" />
        </div>
        <h2 style={{ fontSize: '2.3rem', fontWeight: 900, letterSpacing: '-0.02em' }}>
          Create Account
        </h2>
        <div style={{ 
          display: 'inline-flex', 
          alignItems: 'center', 
          gap: '0.45rem', 
          background: 'rgba(16, 185, 129, 0.18)', 
          color: '#34d399', 
          padding: '0.4rem 0.95rem', 
          borderRadius: '9999px', 
          fontSize: '0.82rem', 
          fontWeight: 800, 
          marginTop: '0.7rem' 
        }}>
          <CheckCircle2 size={16} /> 100 ATH BONUS INCLUDED
        </div>
      </div>

      <form onSubmit={handleSignup}>
        <div className="input-group">
          <label className="input-label" htmlFor="su-username">Username</label>
          <input 
            id="su-username"
            type="text" 
            className="form-input" 
            placeholder="3-20 letters, numbers or _"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoFocus
            required
          />
          {username && <Hint ok={usernameOk}>{usernameOk ? 'Looks good' : '3-20 characters: letters, numbers, underscore'}</Hint>}
        </div>

        <div className="input-group">
          <label className="input-label" htmlFor="su-password">Password</label>
          <PasswordInput
            id="su-password"
            placeholder="Minimum 6 characters"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {password && (
            <>
              <div className="alloc-bar" style={{ marginTop: '0.6rem' }}>
                <span style={{ width: `${(Math.max(strength, 0.4) / 4) * 100}%`, background: STRENGTH[strength].color }} />
              </div>
              <div className="input-hint" style={{ color: STRENGTH[strength].color }}>
                {passwordOk ? `Strength: ${STRENGTH[strength].label}` : 'At least 6 characters required'}
              </div>
            </>
          )}
        </div>

        <div className="input-group">
          <label className="input-label" htmlFor="su-confirm">Confirm Password</label>
          <PasswordInput
            id="su-confirm"
            placeholder="Repeat password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          {confirmPassword && <Hint ok={matchOk}>{matchOk ? 'Passwords match' : "Passwords don't match"}</Hint>}
        </div>

        <button 
          type="submit" 
          className="btn-aether btn-emerald" 
          style={{ width: '100%', padding: '1.1rem', fontSize: '1.05rem', marginTop: '0.8rem', borderRadius: '16px' }}
          disabled={loading || !formOk}
        >
          {loading ? <><Loader2 size={20} className="spin" /> Creating wallet…</> : <>Claim 100 ATH & Register <ArrowRight size={20} /></>}
        </button>
      </form>

      <div style={{ textAlign: 'center', marginTop: '2rem', fontSize: '0.92rem', color: '#94a3b8' }}>
        Already have an account?{' '}
        <Link to="/login" style={{ color: '#34d399', fontWeight: 800 }}>
          Sign In
        </Link>
      </div>
    </div>
  );
}
