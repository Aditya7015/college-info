'use client';

import { motion } from 'framer-motion';
import {
  Bot,
  Calculator,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Download,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';

const DIRECT_APK_URL = 'https://collegeinfo.dpdns.org/college-info.apk?v=1.0.3';

const APP_HIGHLIGHTS = [
  {
    icon: Calculator,
    title: 'Instant JEE Rank Predictor',
    desc: 'Filter NITs, IIITs, DTU & AKTU colleges by category and quota in seconds.',
  },
  {
    icon: Compass,
    title: 'All 8 Counseling Boards',
    desc: 'JoSAA, CSAB, AKTU, JAC Delhi, IPU, MPDTE & HSTES timelines in one pocket app.',
  },
  {
    icon: Bot,
    title: 'College Info Agent AI',
    desc: '24x7 built-in mentor trained on real closing ranks and counseling rules.',
  },
  {
    icon: ShieldCheck,
    title: '1-Tap UPI & Razorpay Checkout',
    desc: 'Instant verified enrollment via GPay, PhonePe, Paytm or any UPI app.',
  },
];

export function MobileAppBanner() {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(DIRECT_APK_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      id="mobile-app"
      className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="relative overflow-hidden rounded-[2rem] border border-blue-200/80 bg-gradient-to-br from-white via-blue-50/60 to-cyan-50/80 p-6 shadow-[0_20px_60px_rgba(37,99,235,0.10)] dark:border-cyan-400/20 dark:from-[#0B1221] dark:via-[#0D172B] dark:to-[#071A2F] sm:p-10">
        {/* Subtle decorative background accents */}
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-blue-500/10 blur-3xl dark:bg-cyan-500/15" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-cyan-400/15 blur-3xl dark:bg-blue-600/15" />

        <div className="relative grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Copy & 1-Click Download CTA */}
          <div className="lg:col-span-7">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-2xl border border-blue-200 bg-white/90 px-3.5 py-2 text-xs font-bold text-blue-700 shadow-sm dark:border-cyan-400/30 dark:bg-white/10 dark:text-cyan-300 sm:rounded-full sm:py-1.5">
              <Smartphone className="h-3.5 w-3.5 shrink-0" />
              <span>College Info Android App • v1.0.3 (40.7 MB)</span>
              <span className="shrink-0 whitespace-nowrap rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Free Download
              </span>
            </div>

            <h1 className="font-display mt-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              Carry Your Complete{' '}
              <span className="bg-gradient-to-r from-blue-600 to-cyan-500 bg-clip-text text-transparent dark:from-cyan-400 dark:to-blue-400">
                Counseling Companion
              </span>{' '}
              on Android
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
              Download the official College Info Android app directly in one click — no Play Store wait. Get instant rank predictions, course access, and live AI counseling guidance right on your phone.
            </p>

            {/* 4 Highlight Cards */}
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {APP_HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white/85 p-3.5 shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/[0.04]"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600 dark:bg-cyan-500/15 dark:text-cyan-300">
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {item.title}
                      </h3>
                      <p className="mt-0.5 text-[11px] leading-snug text-slate-600 dark:text-slate-400">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Single-Click APK Download Button & Share Link */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <motion.a
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                href="/college-info.apk?v=1.0.3"
                download="college-info-v1.0.3.apk"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 px-5 py-3.5 text-sm font-extrabold text-white shadow-xl shadow-blue-600/25 transition hover:brightness-110 sm:w-auto sm:px-6"
              >
                <Download className="h-5 w-5 shrink-0" />
                <span className="whitespace-nowrap">Download Android App (.apk)</span>
                <span className="shrink-0 whitespace-nowrap rounded-lg bg-white/20 px-2 py-0.5 text-[10px] font-bold">
                  40.7 MB
                </span>
              </motion.a>

              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-xs font-bold text-slate-800 shadow-sm transition hover:border-blue-400 hover:text-blue-600 dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:border-cyan-400 sm:w-auto"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-500" />
                    Link Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
                    Copy Direct App Link
                  </>
                )}
              </button>
            </div>

            {/* Simple 3-Step Install Guide for Students */}
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                1. Tap Download APK
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                2. Open file & allow &ldquo;Install unknown apps&rdquo;
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                3. Launch College Info
              </span>
            </div>
          </div>

          {/* Right Branded QR & Phone Preview Card */}
          <div className="lg:col-span-5">
            <div className="mx-auto max-w-sm rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-xl dark:border-white/15 dark:bg-[#060B18]">
              <div className="mx-auto flex items-center justify-center gap-2.5">
                <img
                  src="/images/college-info-logo.webp"
                  alt="College Info App Icon"
                  className="h-11 w-11 rounded-2xl border border-slate-200 bg-black object-cover shadow-sm dark:border-white/15"
                />
                <div className="text-left">
                  <p className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                    College<span className="text-blue-600 dark:text-cyan-400">Info</span> App
                  </p>
                  <p className="flex flex-wrap items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    <Sparkles className="h-3 w-3 shrink-0" />
                    <span className="whitespace-nowrap">Connected Live • Android 8.0+</span>
                  </p>
                </div>
              </div>

              <div className="mx-auto mt-5 inline-flex rounded-2xl border border-slate-200 bg-white p-4 shadow-inner">
                <QRCodeSVG
                  value={DIRECT_APK_URL}
                  size={168}
                  level="M"
                  includeMargin={false}
                />
              </div>

              <p className="mt-4 text-xs font-bold text-slate-800 dark:text-slate-100">
                On a laptop or desktop?
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                Scan this QR code with your Android phone camera to download & install{' '}
                <code className="whitespace-nowrap rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-white/10 dark:text-cyan-300">
                  college-info.apk
                </code>{' '}
                in one tap.
              </p>

              <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-[10px] font-medium text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                Verified build • Package{' '}
                <span className="font-bold text-slate-900 dark:text-white">
                  com.collegeinfo.app
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
