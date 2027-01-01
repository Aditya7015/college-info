'use client';

import { useStudentAuth } from '@/lib/studentAuth';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MailCheck,
  ShieldCheck,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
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

function validateClientPhone(raw: string): string | null {
  const cleaned = raw.replace(/[\s\-().]/g, '');
  let digits = cleaned.startsWith('+') ? cleaned.slice(1) : cleaned;
  if (digits.startsWith('91') && digits.length === 12) digits = digits.slice(2);
  else if (digits.startsWith('0') && digits.length === 11) digits = digits.slice(1);
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) return digits;
  if (/^\d{11,15}$/.test(digits)) return `+${digits}`;
  return null;
}

function validateClientPassword(password: string): string | null {
  if (password.length < 8 || password.length > 120) {
    return 'Password must be at least 8 characters long.';
  }
  if (/\s/.test(password)) {
    return 'Password cannot contain spaces.';
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Password must include at least one letter and one number.';
  }
  return null;
}

export function StudentAuthModal() {
  const {
    modalOpen,
    modalOptions,
    closeAuthModal,
    sendOtp,
    forgotPassword,
    resetPassword,
    login,
    register,
  } = useStudentAuth();

  const [mode, setMode] = useState<'register' | 'login' | 'forgot'>('register');
  const [step, setStep] = useState<'details' | 'otp'>('details');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [examRank, setExamRank] = useState('');
  const [targetCounseling, setTargetCounseling] = useState('JOSAA');
  const [homeState, setHomeState] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!modalOpen) return;
    setMode(modalOptions.mode ?? 'register');
    setStep('details');
    setOtp('');
    setNewPassword('');
    setShowPassword(false);
    setError('');
    setNotice('');
    if (modalOptions.prefillRank) setExamRank(modalOptions.prefillRank);
    if (modalOptions.prefillCounseling && modalOptions.prefillCounseling !== 'ALL') {
      setTargetCounseling(modalOptions.prefillCounseling);
    }
    if (modalOptions.prefillHomeState) setHomeState(modalOptions.prefillHomeState);
  }, [modalOpen, modalOptions]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  if (!modalOpen) return null;

  const handleRequestSignupOtp = async () => {
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const normalizedPhone = validateClientPhone(phone);
    if (cleanName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!normalizedPhone) {
      setError('Please enter a valid 10-digit Indian mobile number (starting with 6-9).');
      return;
    }
    const passwordErr = validateClientPassword(password);
    if (passwordErr) {
      setError(passwordErr);
      return;
    }

    setError('');
    setNotice('');
    setLoading(true);
    try {
      const res = await sendOtp({ name: cleanName, email: cleanEmail, phone: normalizedPhone });
      setCooldown(res.cooldownSeconds || 45);
      setStep('otp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestResetOtp = async () => {
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter your registered email address.');
      return;
    }
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const res = await forgotPassword(cleanEmail);
      setCooldown(res.cooldownSeconds || 45);
      setStep('otp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send password reset code.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (mode === 'login') {
      setLoading(true);
      try {
        await login(email.trim(), password);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Invalid email or password.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'forgot') {
      if (step === 'details') {
        await handleRequestResetOtp();
        return;
      }
      const cleanOtp = otp.trim();
      if (!/^\d{6}$/.test(cleanOtp)) {
        setError('Please enter the 6-digit reset code.');
        return;
      }
      const newPassErr = validateClientPassword(newPassword);
      if (newPassErr) {
        setError(newPassErr);
        return;
      }
      setLoading(true);
      try {
        const res = await resetPassword({
          email: email.trim(),
          otp: cleanOtp,
          newPassword,
        });
        setPassword('');
        setNewPassword('');
        setOtp('');
        setMode('login');
        setStep('details');
        setNotice(res.message || 'Password updated! Sign in with your new password.');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Password reset failed.');
      } finally {
        setLoading(false);
      }
      return;
    }

    // mode === 'register'
    if (step === 'details') {
      await handleRequestSignupOtp();
      return;
    }

    const cleanOtp = otp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setError('Please enter the 6-digit verification code sent to your email or WhatsApp.');
      return;
    }

    setLoading(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        phone: validateClientPhone(phone) || phone.trim(),
        password,
        otp: cleanOtp,
        examRank: examRank.trim() || undefined,
        targetCounseling,
        homeState: homeState.trim() || undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed. Please try again.');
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
          className="relative max-h-[92vh] w-full max-w-md overflow-hidden overflow-y-auto rounded-3xl border border-slate-200/90 bg-white shadow-2xl shadow-blue-950/30 dark:border-white/15 dark:bg-[#0B1221]"
        >
          {/* Premium Gradient Accent Bar */}
          <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-cyan-500 to-indigo-600" />

          <div className="relative p-6">
            <button
              type="button"
              onClick={closeAuthModal}
              aria-label="Close authentication modal"
              className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 transition hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/70 bg-blue-50 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-blue-700 dark:border-cyan-500/30 dark:bg-cyan-500/15 dark:text-cyan-300">
              {mode === 'forgot' ? (
                <KeyRound className="h-3.5 w-3.5" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {mode === 'forgot' ? 'Account Recovery' : 'College Info Student Portal'}
            </div>

            <h3 className="font-display mt-3 text-xl font-extrabold text-slate-900 dark:text-white">
              {mode === 'forgot'
                ? step === 'otp'
                  ? 'Enter OTP & New Password'
                  : 'Reset Your Password'
                : mode === 'login'
                  ? 'Welcome Back'
                  : step === 'otp'
                    ? 'Verify Email & WhatsApp'
                    : 'Create Free Account'}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {mode === 'forgot'
                ? step === 'otp'
                  ? `Enter the 6-digit reset code sent to ${email.trim()} and your registered WhatsApp.`
                  : 'Enter your registered email and we will send a 6-digit reset code to both your Email and WhatsApp.'
                : mode === 'register' && step === 'otp'
                  ? `We sent a 6-digit verification code to ${email.trim()} and your WhatsApp (${phone.trim()}).`
                  : modalOptions.reason ||
                    'Unlock live 9-board Rank Predictor results, save your rank, and receive cutoff alerts.'}
            </p>

            {/* Mode Tabs (hidden during forgot password) */}
            {mode !== 'forgot' && (
              <div className="mt-4 grid grid-cols-2 rounded-2xl border border-slate-200 bg-slate-100/80 p-1 dark:border-white/10 dark:bg-[#060B18]">
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setStep('details');
                    setError('');
                    setNotice('');
                  }}
                  className={`min-h-[38px] rounded-xl text-xs font-extrabold transition ${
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
                    setStep('details');
                    setError('');
                    setNotice('');
                  }}
                  className={`min-h-[38px] rounded-xl text-xs font-extrabold transition ${
                    mode === 'login'
                      ? 'bg-white text-blue-700 shadow-sm dark:bg-[#0B1221] dark:text-cyan-300'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Sign In
                </button>
              </div>
            )}

            {notice && (
              <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                {notice}
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              {mode === 'forgot' ? (
                step === 'details' ? (
                  <>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Registered Email *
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

                    <button
                      type="submit"
                      disabled={loading}
                      className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-blue-600/20 transition hover:brightness-110 disabled:opacity-60"
                    >
                      <KeyRound className="h-4 w-4" />
                      {loading ? 'Sending Reset OTP...' : 'Send Reset OTP'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setStep('details');
                        setError('');
                      }}
                      className="inline-flex w-full items-center justify-center gap-1 pt-1 text-xs font-bold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Back to Sign In
                    </button>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        6-Digit Reset OTP *
                      </label>
                      <input
                        required
                        inputMode="numeric"
                        maxLength={6}
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="Enter 6-digit code"
                        className="mt-1 w-full rounded-xl border border-blue-400 bg-slate-50 px-4 py-3 text-center font-mono text-lg font-extrabold tracking-[0.4em] text-slate-900 outline-none focus:border-blue-600 dark:border-cyan-500/50 dark:bg-[#060B18] dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        New Password *
                      </label>
                      <div className="relative mt-1">
                        <input
                          required
                          type={showPassword ? 'text' : 'password'}
                          minLength={8}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Min 8 chars (letter + number)"
                          className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-3.5 pr-11 text-sm font-semibold text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#060B18] dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((s) => !s)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-white/10"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setStep('details');
                          setError('');
                        }}
                        className="inline-flex items-center gap-1 font-bold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Change email
                      </button>
                      <button
                        type="button"
                        disabled={cooldown > 0 || loading}
                        onClick={handleRequestResetOtp}
                        className="font-bold text-blue-600 disabled:text-slate-400 dark:text-cyan-400"
                      >
                        {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-blue-600/20 transition hover:brightness-110 disabled:opacity-60"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      {loading ? 'Updating Password...' : 'Reset Password'}
                    </button>
                  </>
                )
              ) : mode === 'register' && step === 'otp' ? (
                <>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      6-Digit Verification OTP *
                    </label>
                    <input
                      required
                      inputMode="numeric"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="Enter 6-digit code"
                      className="mt-1 w-full rounded-xl border border-blue-400 bg-slate-50 px-4 py-3 text-center font-mono text-lg font-extrabold tracking-[0.4em] text-slate-900 outline-none focus:border-blue-600 dark:border-cyan-500/50 dark:bg-[#060B18] dark:text-white"
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setStep('details');
                        setError('');
                      }}
                      className="inline-flex items-center gap-1 font-bold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Edit details
                    </button>
                    <button
                      type="button"
                      disabled={cooldown > 0 || loading}
                      onClick={handleRequestSignupOtp}
                      className="font-bold text-blue-600 disabled:text-slate-400 dark:text-cyan-400"
                    >
                      {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-blue-600/20 transition hover:brightness-110 disabled:opacity-60"
                  >
                    <MailCheck className="h-4 w-4" />
                    {loading ? 'Verifying OTP...' : 'Verify & Unlock Predictor'}
                  </button>
                </>
              ) : (
                <>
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
                            inputMode="tel"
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
                            inputMode="numeric"
                            value={examRank}
                            onChange={(e) => setExamRank(e.target.value.replace(/\D/g, ''))}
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
                    <div className="flex items-center justify-between">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Password *
                      </label>
                      {mode === 'login' && (
                        <button
                          type="button"
                          onClick={() => {
                            setMode('forgot');
                            setStep('details');
                            setError('');
                            setNotice('');
                          }}
                          className="text-[11px] font-bold text-blue-600 hover:underline dark:text-cyan-400"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative mt-1">
                      <input
                        required
                        type={showPassword ? 'text' : 'password'}
                        minLength={mode === 'register' ? 8 : 6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={
                          mode === 'register'
                            ? 'Min 8 chars (letter + number)'
                            : 'Enter your password'
                        }
                        className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-3.5 pr-11 text-sm font-semibold text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#060B18] dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-white/10"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-blue-600/20 transition hover:brightness-110 disabled:opacity-60"
                  >
                    {mode === 'register' ? (
                      <>
                        <UserPlus className="h-4 w-4" />
                        {loading ? 'Sending Verification OTP...' : 'Send Email & WhatsApp OTP'}
                      </>
                    ) : (
                      <>
                        <Lock className="h-4 w-4" />
                        {loading ? 'Signing In...' : 'Sign In'}
                      </>
                    )}
                  </button>
                </>
              )}
            </form>

            <div className="mt-4 flex items-center justify-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              <span>Email &amp; WhatsApp OTP verified • 100% Free</span>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
