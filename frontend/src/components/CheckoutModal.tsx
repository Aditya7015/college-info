'use client';

import { apiFetch, Course } from '@/lib/api';
import { useStudentAuth } from '@/lib/studentAuth';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  QrCode,
  ShieldCheck,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';

interface CheckoutModalProps {
  course: Course | null;
  onClose: () => void;
}

interface EnrollmentResponse {
  enrollment: { id: string; paymentStatus: string };
  paymentMethod?: 'razorpay' | 'upi';
  razorpay?: {
    orderId: string;
    amount: number;
    currency: string;
    keyId: string;
    name: string;
    description: string;
    mode: string;
  } | null;
  upi: {
    vpa: string;
    merchantName: string;
    amount: number;
    upiUri: string;
    reference: string;
  };
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (res: { error?: { description?: string } }) => void) => void;
    };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutModal({ course, onClose }: CheckoutModalProps) {
  const { user, openAuthModal, register } = useStudentAuth();
  const [step, setStep] = useState<'details' | 'upi' | 'done'>('details');
  const [studentName, setStudentName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [examRank, setExamRank] = useState('');
  const [category, setCategory] = useState('GENERAL');
  const [createAccount, setCreateAccount] = useState(false);
  const [accountPassword, setAccountPassword] = useState('');
  const [utrNumber, setUtrNumber] = useState('');
  const [paymentId, setPaymentId] = useState('');
  const [isAutoVerified, setIsAutoVerified] = useState(false);
  const [razorpayReady, setRazorpayReady] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [order, setOrder] = useState<EnrollmentResponse | null>(null);

  useEffect(() => {
    apiFetch<{ razorpayEnabled: boolean }>('/enrollments/payment-config')
      .then((res) => setRazorpayReady(res.razorpayEnabled))
      .catch(() => setRazorpayReady(false));
  }, []);

  useEffect(() => {
    if (!user) return;
    setStudentName((prev) => prev || user.name || '');
    setEmail((prev) => prev || user.email || '');
    setPhone((prev) => prev || user.phone || '');
    setExamRank((prev) => prev || user.examRank || '');
  }, [user]);

  if (!course) return null;

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      // Optional student account creation — never blocks guest checkout
      if (!user && createAccount && accountPassword.trim().length >= 6) {
        try {
          await register({
            name: studentName,
            email,
            phone,
            password: accountPassword.trim(),
            examRank: examRank.trim() || undefined,
          });
        } catch {
          // If email already exists or registration fails, continue guest checkout smoothly
        }
      }

      const res = await apiFetch<EnrollmentResponse>('/enrollments', {
        method: 'POST',
        body: JSON.stringify({
          studentName,
          email,
          phone,
          examRank,
          category,
          courseId: course.id,
        }),
      });
      setOrder(res);

      if (res.razorpay) {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          setError('Unable to load Razorpay checkout script. Please disable any blocker and retry.');
          setLoading(false);
          return;
        }

        const rzp = new window.Razorpay({
          key: res.razorpay.keyId,
          amount: res.razorpay.amount,
          currency: res.razorpay.currency,
          name: res.razorpay.name,
          description: res.razorpay.description,
          order_id: res.razorpay.orderId,
          prefill: {
            name: studentName,
            email,
            contact: phone,
          },
          notes: {
            enrollmentId: res.enrollment.id,
            examRank: examRank || 'N/A',
            category,
          },
          theme: {
            color: '#2563EB',
          },
          modal: {
            ondismiss: () => {
              setLoading(false);
            },
          },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            try {
              setLoading(true);
              await apiFetch(`/enrollments/${res.enrollment.id}/razorpay/verify`, {
                method: 'POST',
                body: JSON.stringify(response),
              });
              setPaymentId(response.razorpay_payment_id);
              setIsAutoVerified(true);
              setStep('done');
            } catch (err) {
              setError(
                err instanceof Error
                  ? err.message
                  : 'Payment signature verification failed',
              );
            } finally {
              setLoading(false);
            }
          },
        });

        rzp.on('payment.failed', (resp) => {
          setError(resp?.error?.description ?? 'Payment failed. Please try again.');
          setLoading(false);
        });

        rzp.open();
        return;
      }

      setStep('upi');
      setLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start checkout');
      setLoading(false);
    }
  };

  const handleSubmitUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setError('');
    setLoading(true);
    try {
      await apiFetch(`/enrollments/${order.enrollment.id}/utr`, {
        method: 'PATCH',
        body: JSON.stringify({ utrNumber }),
      });
      setIsAutoVerified(false);
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit UTR');
    } finally {
      setLoading(false);
    }
  };

  const copyVpa = () => {
    if (!order) return;
    navigator.clipboard.writeText(order.upi.vpa);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      >
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.94, opacity: 0 }}
          className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-white/15 dark:bg-[#0B1221] sm:p-6"
        >
          <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-white/10">
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                {razorpayReady
                  ? 'Razorpay Instant Checkout • UPI / Cards / NetBanking'
                  : 'Secure Direct Checkout'}
              </span>
              <h3 className="font-display mt-1 text-xl font-bold text-slate-900 dark:text-white">
                {course.title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Amount Payable:{' '}
                <span className="font-bold text-slate-900 dark:text-white">
                  ₹{course.priceInr}
                </span>
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label="Close checkout"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-600 dark:text-rose-300">
              {error}
            </div>
          )}

          {step === 'details' && (
            <form onSubmit={handleCreateOrder} className="mt-5 space-y-3.5">
              {!user && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
                  <span>No account required to enroll.</span>
                  <button
                    type="button"
                    onClick={() => openAuthModal({ mode: 'login' })}
                    className="font-extrabold text-blue-600 hover:underline dark:text-cyan-400"
                  >
                    Sign in to auto-fill
                  </button>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Full Name *
                </label>
                <input
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-black/30 dark:text-white dark:focus:border-cyan-400"
                  placeholder="Enter student name"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Email *
                  </label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-black/30 dark:text-white dark:focus:border-cyan-400"
                    placeholder="you@example.com"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    WhatsApp Number *
                  </label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-black/30 dark:text-white dark:focus:border-cyan-400"
                    placeholder="9876543210"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    JEE Main CRL Rank
                  </label>
                  <input
                    value={examRank}
                    onChange={(e) => setExamRank(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-black/30 dark:text-white dark:focus:border-cyan-400"
                    placeholder="e.g. 42500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#090F1D] dark:text-white dark:focus:border-cyan-400"
                  >
                    <option value="GENERAL">General</option>
                    <option value="OBC-NCL">OBC-NCL</option>
                    <option value="EWS">EWS</option>
                    <option value="SC">SC</option>
                    <option value="ST">ST</option>
                  </select>
                </div>
              </div>

              {!user && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-white/10 dark:bg-white/[0.03]">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={createAccount}
                      onChange={(e) => setCreateAccount(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>Also create a free account (optional — unlocks Rank Predictor)</span>
                  </label>
                  {createAccount && (
                    <input
                      type="password"
                      minLength={6}
                      required={createAccount}
                      value={accountPassword}
                      onChange={(e) => setAccountPassword(e.target.value)}
                      placeholder="Set a password (min 6 characters)"
                      className="mt-2.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-black/30 dark:text-white"
                    />
                  )}
                </div>
              )}

              <button
                disabled={loading}
                type="submit"
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/25 transition hover:brightness-110 disabled:opacity-60"
              >
                <CreditCard className="h-4 w-4" />
                {loading
                  ? 'Opening Secure Checkout...'
                  : `Pay ₹${course.priceInr} & Enroll Instantly`}
              </button>
            </form>
          )}

          {step === 'upi' && order && (
            <form onSubmit={handleSubmitUtr} className="mt-5 space-y-4 text-center">
              <div className="mx-auto inline-flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <QRCodeSVG value={order.upi.upiUri} size={172} />
                <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-slate-800">
                  <QrCode className="h-3.5 w-3.5 text-blue-600" />
                  Scan with GPay / PhonePe / Paytm
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-white/10 dark:bg-white/[0.04]">
                <span className="text-slate-600 dark:text-slate-400">
                  UPI ID:{' '}
                  <strong className="text-slate-900 dark:text-white">
                    {order.upi.vpa}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={copyVpa}
                  className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-500 dark:text-cyan-400 dark:hover:text-cyan-300"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy
                    </>
                  )}
                </button>
              </div>

              <div className="text-left">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Enter 12-Digit UPI UTR / Reference Number *
                </label>
                <input
                  required
                  minLength={6}
                  value={utrNumber}
                  onChange={(e) => setUtrNumber(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-black/30 dark:text-white dark:focus:border-cyan-400"
                  placeholder="e.g. 435912847561"
                />
              </div>

              {!user && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-white/10 dark:bg-white/[0.03]">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={createAccount}
                      onChange={(e) => setCreateAccount(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>Also create a free account (optional — unlocks Rank Predictor)</span>
                  </label>
                  {createAccount && (
                    <input
                      type="password"
                      minLength={6}
                      required={createAccount}
                      value={accountPassword}
                      onChange={(e) => setAccountPassword(e.target.value)}
                      placeholder="Set a password (min 6 characters)"
                      className="mt-2.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-black/30 dark:text-white"
                    />
                  )}
                </div>
              )}

              <button
                disabled={loading}
                type="submit"
                className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
              >
                {loading ? 'Submitting UTR...' : 'Confirm Payment & Enroll'}
              </button>
            </form>
          )}

          {step === 'done' && order && (
            <div className="mt-6 py-4 text-center">
              <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500 dark:text-emerald-400" />
              <h4 className="font-display mt-3 text-xl font-bold text-slate-900 dark:text-white">
                {isAutoVerified
                  ? 'Payment Verified & Enrollment Confirmed!'
                  : 'Enrollment Submitted!'}
              </h4>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {isAutoVerified ? (
                  <>
                    Razorpay Payment ID{' '}
                    <strong className="text-emerald-600 dark:text-emerald-400">
                      {paymentId}
                    </strong>{' '}
                    for <strong className="text-slate-900 dark:text-white">{course.title}</strong> is
                    instantly verified. Our counseling mentor will message you on
                    WhatsApp shortly with your onboarding steps.
                  </>
                ) : (
                  <>
                    Reference{' '}
                    <strong className="text-blue-600 dark:text-cyan-300">
                      {order.upi.reference}
                    </strong>{' '}
                    with UTR{' '}
                    <strong className="text-slate-900 dark:text-white">{utrNumber}</strong> is
                    queued for verification. Our mentor team will reach out on WhatsApp
                    shortly.
                  </>
                )}
              </p>
              <button
                onClick={onClose}
                className="mt-6 rounded-xl bg-slate-900 px-6 py-2.5 text-xs font-bold text-white hover:bg-blue-600 dark:bg-white dark:text-slate-950 dark:hover:bg-cyan-300"
              >
                Back to College Info
              </button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
