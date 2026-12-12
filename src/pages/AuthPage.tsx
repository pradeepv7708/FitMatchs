import React, { useState } from 'react';
import { Lock, Mail, UserCheck, ArrowRight, ShieldAlert } from 'lucide-react';
import { useFitMatch } from '../context/FitMatchContext';
import {
  isAuthorizedAdmin,
  registerWithEmail,
  requestPasswordReset,
  signInWithEmail,
} from '../services/dataService';

type AuthMode = 'login' | 'register' | 'reset';

export const AuthPage: React.FC = () => {
  const { setCurrentUser, setRoute, supabaseEnabled, loadDemoUserSession } = useFitMatch();
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        const res = await signInWithEmail(email, password);
        if (res.error || !res.user) {
          setError(res.error ?? 'Could not sign in.');
        } else {
          setCurrentUser(res.user);
          setRoute(isAuthorizedAdmin(res.user) ? 'admin' : 'compare');
        }
      } else if (mode === 'register') {
        const res = await registerWithEmail(name, email, password, privacyConsent);
        if (res.error || !res.user) {
          setError(res.error ?? 'Could not register.');
        } else {
          setCurrentUser(res.user);
          setRoute('measurements');
        }
      } else {
        const res = await requestPasswordReset(email);
        if (res.error) setError(res.error);
        else setInfoMsg(res.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="rounded-3xl border border-[#E6DFD5] bg-white p-6 shadow-sm sm:p-10">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#9A6B42]">
            FitMatch Account
          </span>
          <span className="rounded-full border border-[#E6DFD5] bg-[#FAF8F5] px-3 py-1 text-[11px] font-medium text-[#6E6A63]">
            {supabaseEnabled ? 'Supabase Auth Connected' : 'Local Browser Session Mode'}
          </span>
        </div>

        <h1 className="mt-2 font-editorial text-3xl font-semibold text-[#1C1B19]">
          {mode === 'login'
            ? 'Welcome back'
            : mode === 'register'
              ? 'Create your private fit profile'
              : 'Reset your password'}
        </h1>
        <p className="mt-1.5 text-sm text-[#6E6A63]">
          {mode === 'login'
            ? 'Sign in to access your saved body measurements and brand recommendations.'
            : mode === 'register'
              ? 'Save your measurements once and manage multiple profiles securely.'
              : 'Enter your registered email to receive a reset link.'}
        </p>

        {/* Mode Switch Tabs */}
        <div className="mt-6 grid grid-cols-3 gap-1 rounded-2xl bg-[#F3EFEA] p-1 text-xs font-semibold">
          {(['login', 'register', 'reset'] as AuthMode[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setMode(tab);
                setError(null);
                setInfoMsg(null);
              }}
              className={`rounded-xl py-2 capitalize transition ${
                mode === tab ? 'bg-white text-[#1C1B19] shadow-xs' : 'text-[#6E6A63]'
              }`}
            >
              {tab === 'reset' ? 'Reset Password' : tab}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {infoMsg && (
          <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800">
            {infoMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#3A3733]">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Rohan Sharma"
                className="mt-1.5 w-full rounded-xl border border-[#D6CFC5] bg-[#FAF8F5] px-4 py-2.5 text-sm text-[#1C1B19] focus:border-[#1C1B19] focus:bg-white focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#3A3733]">
              {mode === 'login' ? 'Email or Username' : 'Email Address'}
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#6E6A63]" />
              <input
                type={mode === 'login' ? 'text' : 'email'}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={mode === 'login' ? 'Email or username' : 'you@example.com'}
                className="w-full rounded-xl border border-[#D6CFC5] bg-[#FAF8F5] py-2.5 pl-10 pr-4 text-sm text-[#1C1B19] focus:border-[#1C1B19] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {mode !== 'reset' && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#3A3733]">
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#6E6A63]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-[#D6CFC5] bg-[#FAF8F5] py-2.5 pl-10 pr-4 text-sm text-[#1C1B19] focus:border-[#1C1B19] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          )}

          {mode === 'register' && (
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#E6DFD5] bg-[#FAF8F5] p-3.5 text-xs leading-relaxed text-[#3A3733]">
              <input
                type="checkbox"
                checked={privacyConsent}
                onChange={(e) => setPrivacyConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#D6CFC5] accent-[#1C1B19]"
              />
              <span>
                I explicitly consent to FitMatch storing my personal body measurements for size
                recommendations. I understand my measurements are never sold or used for
                advertising and can be exported or deleted at any time.
              </span>
            </label>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1C1B19] py-3 text-sm font-semibold text-[#FAF8F5] transition hover:bg-[#3A3733] disabled:opacity-60"
          >
            <span>
              {loading
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : mode === 'register'
                    ? 'Create Account'
                    : 'Send Reset Link'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {/* Demo Quick Access (Shopper only — Admin requires Pradeep V login) */}
        {!supabaseEnabled && (
          <div className="mt-8 border-t border-[#E6DFD5] pt-6">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#6E6A63]">
              Quick Demo Access
            </div>
            <p className="mt-1 text-xs text-[#6E6A63]">
              Try FitMatch instantly with a sample shopper profile:
            </p>
            <div className="mt-3">
              <button
                type="button"
                onClick={() => {
                  loadDemoUserSession(false);
                  setRoute('compare');
                }}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#D6CFC5] bg-[#FAF8F5] px-4 py-2.5 text-xs font-semibold text-[#1C1B19] transition hover:border-[#1C1B19]"
              >
                <UserCheck className="h-4 w-4" />
                <span>Try Demo Shopper Profile</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
