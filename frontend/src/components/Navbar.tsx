'use client';

import { useTheme } from '@/components/ThemeProvider';
import { useStudentAuth } from '@/lib/studentAuth';
import { motion, useScroll, useSpring } from 'framer-motion';
import {
  ArrowRight,
  Calculator,
  ChevronDown,
  Download,
  Flame,
  GraduationCap,
  Heart,
  LogOut,
  Menu,
  Moon,
  Play,
  ShieldCheck,
  Sun,
  Tv,
  UserCircle2,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

interface NavbarProps {
  subscribersCount?: string;
  totalViews?: string;
  mentoredCount?: string;
  youtubeUrl?: string;
  savedCount?: number;
  onWatchDemo?: () => void;
}

const NAV_ROUTES = [
  { href: '/', label: 'Home' },
  { href: '/courses', label: 'Courses', hot: true },
  { href: '/counselings', label: 'Counselings' },
  { href: '/simulator', label: 'Rank Simulator' },
  { href: '/videos', label: 'Videos' },
];

export function Navbar({
  subscribersCount = '14,000+',
  totalViews = '6 Lakh+',
  mentoredCount = '5,000+',
  youtubeUrl = 'https://www.youtube.com/@collegeinfo77',
  savedCount = 0,
  onWatchDemo,
}: NavbarProps) {
  const { theme, toggleTheme } = useTheme();
  const { user, openAuthModal, logout } = useStudentAuth();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 26,
    restDelta: 0.001,
  });

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname?.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl transition-colors duration-300 dark:border-white/10 dark:bg-[#060B18]/90">
      {/* Slim Brand Promo Strip */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-cyan-600 px-3 py-2 text-center text-[11px] font-semibold text-white dark:from-blue-900 dark:via-indigo-900 dark:to-cyan-800 sm:px-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5">
            <Flame className="h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span>
              <strong>{mentoredCount} Mentored</strong> • <strong>{totalViews} Views</strong>
            </span>
          </span>
          <Link
            href="/courses"
            className="inline-flex min-h-[28px] items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white transition hover:bg-white hover:text-blue-700"
          >
            Plans (50% OFF)
            <ArrowRight className="h-3 w-3" />
          </Link>
          <a
            href="/college-info.apk?v=1.0.11"
            download="college-info-v1.0.11.apk"
            className="hidden min-h-[28px] items-center gap-1 rounded-full bg-emerald-400/25 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white transition hover:bg-white hover:text-emerald-700 sm:inline-flex"
          >
            <Download className="h-3 w-3" />
            Get Android App
          </a>
        </div>
      </div>

      {/* Reading / Scroll Progress Bar */}
      <motion.div
        style={{ scaleX }}
        className="h-[2.5px] w-full origin-left bg-gradient-to-r from-blue-600 via-cyan-500 to-amber-400"
      />

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand Identity */}
        <Link href="/" className="group flex shrink-0 items-center gap-2.5">
          <div className="relative h-10 w-10 overflow-hidden rounded-xl border border-slate-200 bg-black shadow-md transition-transform group-hover:scale-105 dark:border-white/15">
            <img
              src="/images/college-info-logo.webp"
              alt="College Info Logo"
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                College<span className="text-blue-600 dark:text-cyan-400">Info</span>
              </span>
              <span className="hidden rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 xl:inline-block">
                5+ Yrs
              </span>
            </div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
              Dream College Counseling
            </p>
          </div>
        </Link>

        {/* Multi-Route Center Pill Navigation */}
        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-1 rounded-2xl border border-slate-200/80 bg-slate-100/75 p-1 text-xs font-bold dark:border-white/10 dark:bg-white/[0.04] lg:flex"
        >
          {NAV_ROUTES.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 transition ${
                  active
                    ? 'bg-white text-blue-700 shadow-sm dark:bg-[#0B1221] dark:text-cyan-300'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                {item.hot && (
                  <span className="rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                    Plans
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          <a
            href={youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 transition hover:bg-red-100 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/20 xl:flex"
          >
            <Tv className="h-3.5 w-3.5 text-red-500 dark:text-red-400" />
            <span>{subscribersCount}</span>
          </a>

          {savedCount > 0 && (
            <Link
              href="/courses"
              title="Shortlisted Counseling Plans"
              className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
            >
              <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />
              <span>{savedCount}</span>
            </Link>
          )}

          {onWatchDemo && (
            <button
              onClick={onWatchDemo}
              className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10 lg:flex"
            >
              <Play className="h-3 w-3 fill-blue-600 text-blue-600 dark:fill-cyan-400 dark:text-cyan-400" />
              Tour
            </button>
          )}

          <button
            onClick={toggleTheme}
            aria-label="Toggle light and dark mode"
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:border-white/15 dark:bg-white/5 dark:text-amber-300 dark:hover:bg-white/10"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4 text-slate-700" />
            )}
          </button>

          {user ? (
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((o) => !o)}
                className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-gradient-to-r from-blue-50 to-cyan-50 py-1 pl-1.5 pr-3 text-xs font-bold text-slate-800 shadow-sm transition hover:border-blue-300 dark:border-cyan-500/30 dark:from-blue-950/60 dark:to-cyan-950/40 dark:text-white"
              >
                <span className="relative inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 text-[11px] font-extrabold text-white shadow-sm">
                  {user.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500 dark:border-[#060B18]" />
                </span>
                <span className="max-w-[90px] truncate">{user.name.split(' ')[0]}</span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {accountMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setAccountMenuOpen(false)}
                  />
                  <div className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-white/15 dark:bg-[#0B1221]">
                    <div className="bg-gradient-to-r from-blue-600/10 via-cyan-500/10 to-transparent px-4 py-3.5 border-b border-slate-200/80 dark:border-white/10">
                      <div className="flex items-center gap-3">
                        <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 text-xs font-extrabold text-white shadow-md">
                          {user.name
                            .split(' ')
                            .map((n) => n[0])
                            .join('')
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                            {user.name}
                          </p>
                          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {user.email}
                          </p>
                        </div>
                      </div>
                      {(user.examRank || user.targetCounseling) && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {user.targetCounseling && (
                            <span className="rounded-md bg-blue-600/10 px-2 py-0.5 text-[10px] font-extrabold text-blue-700 dark:bg-cyan-500/15 dark:text-cyan-300">
                              {user.targetCounseling}
                            </span>
                          )}
                          {user.examRank && (
                            <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300">
                              Rank #{Number(user.examRank).toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="p-2">
                      <Link
                        href="/simulator"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
                      >
                        <Calculator className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
                        Open Rank Predictor
                      </Link>
                      <Link
                        href="/courses"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
                      >
                        <GraduationCap className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
                        Browse Counseling Plans
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          logout();
                        }}
                        className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-extrabold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal({ mode: 'login' })}
              className="hidden items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50/70 px-3.5 py-2 text-xs font-extrabold text-blue-700 shadow-sm transition hover:bg-blue-100 dark:border-cyan-500/30 dark:bg-cyan-500/10 dark:text-cyan-300 dark:hover:bg-cyan-500/20 sm:inline-flex"
            >
              <UserCircle2 className="h-4 w-4" />
              Sign In
            </button>
          )}

          <Link
            href="/courses"
            className="hidden items-center gap-1.5 rounded-full bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-600/20 transition hover:brightness-110 sm:inline-flex"
          >
            Enroll Now
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

          {/* Mobile/Tablet Drawer Trigger */}
          <button
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 lg:hidden dark:border-white/15 dark:bg-white/5 dark:text-white"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Multi-Route Navigation Menu */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden dark:border-white/10 dark:bg-[#0B1221]">
          <div className="grid gap-1.5">
            {NAV_ROUTES.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex min-h-[44px] items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-bold ${
                    active
                      ? 'bg-blue-50 text-blue-700 dark:bg-cyan-500/10 dark:text-cyan-300'
                      : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/5'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.hot && (
                    <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-extrabold text-amber-700 dark:text-amber-300">
                      50% OFF
                    </span>
                  )}
                </Link>
              );
            })}
            {user ? (
              <button
                type="button"
                onClick={() => {
                  logout();
                  setMobileOpen(false);
                }}
                className="mt-1 flex min-h-[44px] items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
              >
                <span className="inline-flex items-center gap-2">
                  <UserCircle2 className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
                  Signed in as {user.name.split(' ')[0]}
                </span>
                <span className="text-xs font-extrabold text-rose-500">Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openAuthModal({ mode: 'register' });
                }}
                className="mt-1 flex min-h-[44px] items-center justify-between rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-sm font-bold text-blue-700 dark:border-cyan-500/30 dark:bg-cyan-500/10 dark:text-cyan-300"
              >
                <span className="inline-flex items-center gap-2">
                  <UserCircle2 className="h-4 w-4" />
                  Student Account / Sign In
                </span>
                <span className="text-[10px] font-extrabold uppercase">Free</span>
              </button>
            )}
            <a
              href="/college-info.apk?v=1.0.11"
              download="college-info-v1.0.11.apk"
              onClick={() => setMobileOpen(false)}
              className="mt-1 flex min-h-[44px] items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-bold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
            >
              <span className="inline-flex items-center gap-2">
                <Download className="h-4 w-4" />
                Download Android App (.apk)
              </span>
              <span className="text-[10px] font-extrabold uppercase">Free</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
