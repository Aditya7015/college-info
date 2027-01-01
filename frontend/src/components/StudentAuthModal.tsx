'use client';

import { useStudentAuth } from '@/lib/studentAuth';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Lock, Sparkles, UserPlus, X } from 'lucide-react';
import { useEffect, useState } from 'react';

const COUNSELING_OPTIONS = [
  'JOSAA',
  'CSAB',
  'AKTU',
  'MPDTE',
  'JAC_DELHI',
  'JAC_CHD',
  'IPU',
  'WBJEE',
  'REAP',
];

export function StudentAuthModal() {
  const { modalOpen, modalOptions, closeAuthModal, login, register } = useStudentAuth();
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [examRank, setExamRank] = useState('');
  const [targetCounseling, setTargetCounseling] = useState('JOSAA');
  const [homeState, setHomeState] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!modalOpen) return;
    setMode(modalOptions.mode ?? 'register');
    setError('');
    if (modalOptions.prefillRank) setExamRank(modalOptions.prefillRank);
    if (modalOptions.prefillCounseling && modalOptions.prefillCounseling !== 'ALL') {
      setTargetCounseling(modalOptions.prefillCounseling);
    }
    if (modalOptions.prefillHomeState) setHomeState(modalOptions.prefillHomeState);
  }, [modalOpen, modalOptions]);

  if (!modalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'register') {
        await register({
          name,
          email,
          phone,
          password,
          examRank: examRank.trim() || undefined,
          targetCounseling,
          homeState: homeState.trim() || undefined,
        });
      } else {
        await login(email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-white/15 dark:bg-[#0B1221]"
        >
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close authentication modal"
            className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-blue-700 dark:bg-cyan-500/15 dark:text-cyan-300">
            <Sparkles className="h-3.5 w-3.5" />
            100% Free Student Account
          </div>

          <h3 className="font-display mt-3 text-xl font-extrabold text-slate-900 dark:text-white">
            {mode === 'register'
              ? 'Create Account to Unlock Predictor'
              : 'Welcome Back to College Info'}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {modalOptions.reason ||
              'Save your JEE/State rank, view live cutoff predictions across 9 boards, and receive free round-by-round counseling alerts.'}
          </p>

          {/* Mode Tabs */}
          <div className="mt-4 grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-white/10 dark:bg-[#060B18]">
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`min-h-[38px] rounded-lg text-xs font-extrabold transition ${
                mode === 'register'
                  ? 'bg-white text-blue-700 shadow-sm dark:bg-[#0B1221] dark:text-cyan-300'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`min-h-[38px] rounded-lg text-xs font-extrabold transition ${
                mode === 'login'
                  ? 'bg-white text-blue-700 shadow-sm dark:bg-[#0B1221] dark:text-cyan-300'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Sign In
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Full Name *
                  </label>
                  <input
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#060B18] dark:text-white"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      WhatsApp / Phone *
                    </label>
                    <input
                      required
                      minLength={7}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit mobile"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#060B18] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      JEE / State Rank
                    </label>
                    <input
                      value={examRank}
                      onChange={(e) => setExamRank(e.target.value)}
                      placeholder="e.g. 35000"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#060B18] dark:text-white"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Email Address *
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#060B18] dark:text-white"
              />
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Target Counseling
                </label>
                <select
                  value={targetCounseling}
                  onChange={(e) => setTargetCounseling(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#060B18] dark:text-white"
                >
                  {COUNSELING_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Password *
              </label>
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#060B18] dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-blue-600/20 transition hover:brightness-110 disabled:opacity-60"
            >
              {mode === 'register' ? (
                <>
                  <UserPlus className="h-4 w-4" />
                  {loading ? 'Creating Account...' : 'Create Free Account & Unlock'}
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  {loading ? 'Signing In...' : 'Sign In'}
                </>
              )}
            </button>
          </form>

          <div className="mt-4 flex items-center justify-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            <span>No credit card required • Instant access to all 9 boards</span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
