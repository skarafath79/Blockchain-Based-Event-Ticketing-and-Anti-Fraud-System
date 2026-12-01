import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2, ShieldCheck } from 'lucide-react';
import { PublicNavbar } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../../shared/constants';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { signInWithGoogle, loginWithEmail, registerWithEmail } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleGoogleAuth = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      const profile = await signInWithGoogle();
      showToast('success', 'Signed In', `Welcome, ${profile.fullName}`);
      if (profile.role === 'admin') navigate('/admin/dashboard');
      else if (profile.role === 'staff') navigate('/staff/dashboard');
      else navigate('/user/dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setErrorMsg(msg);
      showToast('error', 'Authentication Error', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      if (mode === 'register') {
        await registerWithEmail(fullName, email, password);
        showToast(
          'success',
          'Account Created',
          'Verification email sent. Please verify your email or sign in with Google.'
        );
        navigate('/login');
      } else {
        await loginWithEmail(email, password);
        showToast('success', 'Signed In', 'Welcome back to BlockTicket.');
        navigate('/user/dashboard');
      }
    } catch (err) {
      let msg = err instanceof Error ? err.message : 'Authentication failed.';
      if (msg.includes('auth/operation-not-allowed')) {
        msg =
          'Email/Password sign-in is not enabled in Firebase Console yet. Use "Continue with Google" below, or enable Email/Password under Firebase Console → Authentication → Sign-in method.';
      }
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060914] text-slate-100 flex flex-col">
      <PublicNavbar />

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0b1122] p-8 space-y-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-white">
              {mode === 'login' ? 'Sign In to BlockTicket' : 'Create Your Account'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              {mode === 'login'
                ? 'Access your digital QR tickets, event bookings, or organizer console.'
                : 'Register to book verified event passes and view blockchain records.'}
            </p>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200 leading-relaxed">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleAuth}
            className="w-full flex items-center justify-center gap-2.5 rounded-lg bg-white px-4 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-100 disabled:opacity-60 transition-colors"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="h-4 w-4 text-indigo-600" />
            )}
            Continue with Google
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-800" />
            <span className="mx-3 text-xs text-slate-500">or use email</span>
            <div className="flex-grow border-t border-slate-800" />
          </div>

          <form onSubmit={handleEmailSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60 transition-colors"
            >
              {mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <div className="rounded-xl border border-slate-800 bg-[#070b18] p-3.5 text-xs text-slate-400 leading-relaxed">
            <p className="font-semibold text-slate-200">Demo &amp; Role Access</p>
            <p className="mt-1">
              Sign in with Google using <span className="font-mono text-indigo-300">{BOOTSTRAPPED_ADMIN_EMAIL}</span> for automatic Admin access (includes Role Preview switcher for testing Customer &amp; Staff flows). Other accounts register as Customer and can be promoted in Admin → Users.
            </p>
          </div>

          <p className="text-center text-xs text-slate-400">
            {mode === 'login' ? (
              <>
                New to BlockTicket?{' '}
                <Link to="/register" className="text-indigo-300 hover:underline font-medium">
                  Register here
                </Link>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <Link to="/login" className="text-indigo-300 hover:underline font-medium">
                  Sign in
                </Link>
              </>
            )}
          </p>
        </div>
      </main>
    </div>
  );
}
