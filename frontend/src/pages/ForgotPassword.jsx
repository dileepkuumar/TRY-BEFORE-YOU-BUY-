import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios.js';
import { useToast } from '../components/Toast.jsx';

export default function ForgotPassword() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [stage, setStage] = useState('request'); // request | reset
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const requestReset = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      // Demo backend returns the token directly instead of emailing it
      if (data.resetToken) {
        setToken(data.resetToken);
        setStage('reset');
        toast.info('Reset token generated — set a new password below.');
      } else {
        toast.success(data.message);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const doReset = async (e) => {
    e.preventDefault();
    if (password.length < 6) return toast.error('Password must be at least 6 characters');
    setBusy(true);
    try {
      const { data } = await api.post('/auth/reset-password', { token, password });
      toast.success(data.message);
      setStage('done');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <div className="card p-8">
        <h1 className="text-2xl font-bold text-slate-900">Reset your password</h1>

        {stage === 'request' && (
          <form onSubmit={requestReset} className="mt-6 space-y-4">
            <p className="text-sm text-slate-500">Enter your email and we’ll generate a reset token.</p>
            <div>
              <label className="label">Email</label>
              <input type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <button disabled={busy} className="btn-primary w-full">{busy ? 'Working…' : 'Generate reset token'}</button>
          </form>
        )}

        {stage === 'reset' && (
          <form onSubmit={doReset} className="mt-6 space-y-4">
            <div>
              <label className="label">Reset token</label>
              <input className="input font-mono text-xs" value={token} onChange={(e) => setToken(e.target.value)} />
            </div>
            <div>
              <label className="label">New password</label>
              <input type="password" required className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <button disabled={busy} className="btn-primary w-full">{busy ? 'Updating…' : 'Set new password'}</button>
          </form>
        )}

        {stage === 'done' && (
          <div className="mt-6 text-center">
            <p className="text-sm text-slate-600">Your password has been updated.</p>
            <Link to="/login" className="btn-primary mt-4 inline-flex">Go to login</Link>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-slate-500">
          <Link to="/login" className="font-medium text-brand-600 hover:underline">Back to login</Link>
        </p>
      </div>
    </div>
  );
}
