'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Download,
  MapPin,
  Pause,
  Play,
  Sparkles,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

interface HeroSectionProps {
  subscribersCount?: string;
  totalViews?: string;
  mentoredCount?: string;
  yearsExperience?: string;
  showVideoModal: boolean;
  setShowVideoModal: (v: boolean) => void;
}

const HERO_BACKDROPS = [
  {
    src: '/images/iit-kgp.jpg',
    campus: 'IIT Kharagpur — Main Building',
    short: 'IIT KGP',
    tag: 'JoSAA IITs & NITs',
  },
  {
    src: '/images/iit-bombay.jpg',
    campus: 'IIT Bombay — Academic Complex',
    short: 'IIT Bombay',
    tag: 'Precision Choice Filling',
  },
  {
    src: '/images/nit-trichy.jpg',
    campus: 'NIT Tiruchirappalli — Central Campus',
    short: 'NIT Trichy',
    tag: 'Top NIT Preference Lists',
  },
  {
    src: '/images/nit-rourkela.jpg',
    campus: 'NIT Rourkela — Jubilee Hall',
    short: 'NIT Rourkela',
    tag: 'JoSAA + CSAB Special Rounds',
  },
  {
    src: '/images/iit-madras.jpg',
    campus: 'IIT Madras — Green Campus',
    short: 'IIT Madras',
    tag: 'Branch vs Campus ROI',
  },
  {
    src: '/images/nsut-delhi.jpg',
    campus: 'NSUT & DTU Delhi Campuses',
    short: 'NSUT / DTU',
    tag: 'JAC Delhi & IPU Counseling',
  },
];

const LIVE_ALLOTMENTS = [
  {
    student: 'Aarav • CRL 18,420',
    college: 'NIT Trichy — Production',
    round: 'JoSAA Round 5',
    badge: 'Upgraded +14 Choices',
  },
  {
    student: 'Riya • CRL 36,900',
    college: 'DTU Delhi — Mechanical',
    round: 'JAC Delhi Round 4',
    badge: 'Delhi Quota Optimized',
  },
  {
    student: 'Kabir • CRL 62,150',
    college: 'IIIT Una — CSE',
    round: 'CSAB Special Round 2',
    badge: 'Vacant Seat Rescue',
  },
  {
    student: 'Ananya • CRL 74,800',
    college: 'IET Lucknow — ECE',
    round: 'AKTU UPTAC Round 3',
    badge: 'Smart Choice Locking',
  },
];

const REEL_CHAPTERS = [
  {
    title: '01. Rank & Category Matrix',
    caption:
      'We map your CRL, Category & Home State against 5 years of JoSAA, CSAB & State closing ranks.',
    metric: '120+ Institutes Analyzed',
    image: '/images/iit-bombay.jpg',
  },
  {
    title: '02. Precision Choice-Filling Order',
    caption:
      'Zero guesswork: receive an exact 100+ option preference sheet ordered by placement & cutoff safety.',
    metric: '98.4% Error-Free Locking',
    image: '/images/nit-rourkela.jpg',
  },
  {
    title: '03. Freeze / Float / CSAB Rescue',
    caption:
      'Live round-by-round WhatsApp & 1-on-1 guidance so you never lose an allotted seat in upgradation.',
    metric: '5,000+ Mentored',
    image: '/images/nit-calicut.jpg',
  },
];

export function HeroSection({
  subscribersCount = '14,000+',
  totalViews = '6 Lakh+',
  mentoredCount = '5,000+',
  yearsExperience = '5+ Years',
  showVideoModal,
  setShowVideoModal,
}: HeroSectionProps) {
  const [bgIndex, setBgIndex] = useState(0);
  const [activeCard, setActiveCard] = useState(0);
  const [reelIndex, setReelIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveCard((prev) => (prev + 1) % LIVE_ALLOTMENTS.length);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setReelIndex((prev) => (prev + 1) % REEL_CHAPTERS.length);
      setBgIndex((prev) => (prev + 1) % HERO_BACKDROPS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [isPlaying]);

  return (
    <section className="relative overflow-hidden border-b border-slate-200/80 pb-16 pt-12 dark:border-white/10 sm:pb-24 sm:pt-20">
      {/* Real Crossfading IIT / NIT Campus Photography Backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <AnimatePresence mode="sync">
          <motion.img
            key={HERO_BACKDROPS[bgIndex].src}
            src={HERO_BACKDROPS[bgIndex].src}
            alt={HERO_BACKDROPS[bgIndex].campus}
            initial={{ opacity: 0, scale: 1.09 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.6, ease: 'easeOut' }}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        </AnimatePresence>

        {/* Adaptive Light & Dark Scrims so photography shines while keeping text razor sharp */}
        <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/88 to-white/65 dark:from-[#060B18]/95 dark:via-[#060B18]/88 dark:to-[#060B18]/65" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-50 via-transparent to-white/50 dark:from-[#060B18] dark:via-transparent dark:to-[#060B18]/60" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Copy */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="min-w-0 lg:col-span-6"
          >
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/15 px-3.5 py-1.5 text-xs font-bold text-amber-800 backdrop-blur-md dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              {mentoredCount} Students Mentored to Dream Colleges • {totalViews} Views
            </div>

            <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-6xl">
              Turn Your JEE Rank Into Your{' '}
              <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 bg-clip-text text-transparent dark:from-cyan-400 dark:via-blue-400 dark:to-amber-300">
                Dream Engineering Seat
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-700 dark:text-slate-200 sm:text-lg">
              Backed by <strong className="text-slate-950 dark:text-white">{yearsExperience}</strong> of counseling expertise and{' '}
              <strong className="text-slate-950 dark:text-white">{subscribersCount}</strong> subscribers. Get personalized choice-filling lists & 1-on-1 mentorship for{' '}
              <span className="font-bold text-slate-950 dark:text-white">
                JoSAA, CSAB, AKTU, MPDTE, JAC Delhi, IPU, WBJEE & REAP
              </span>
              .
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <a
                href="#courses"
                className="group inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-6 py-3 text-sm font-bold text-white shadow-xl shadow-blue-600/25 transition hover:scale-[1.02] hover:shadow-blue-600/40 sm:w-auto"
              >
                Explore Counseling Courses
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </a>
              <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center sm:gap-3">
                <Link
                  href="/simulator"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white/85 px-4 py-3 text-xs font-bold text-slate-800 shadow-sm backdrop-blur transition hover:bg-white dark:border-white/20 dark:bg-white/10 dark:text-white dark:hover:bg-white/15 sm:px-5 sm:text-sm"
                >
                  Free Rank Simulator
                </Link>
                <a
                  href="/college-info.apk?v=1.0.10"
                  download="college-info-v1.0.10.apk"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-50/90 px-4 py-3 text-xs font-bold text-emerald-800 shadow-sm backdrop-blur transition hover:bg-emerald-100 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25 sm:text-sm"
                >
                  <Download className="h-4 w-4 shrink-0" />
                  Android App
                </a>
              </div>
            </div>

            {/* Proof Metrics */}
            <div className="mt-10 grid grid-cols-2 gap-4 border-t border-slate-300/70 pt-6 dark:border-white/15 sm:grid-cols-4">
              <div>
                <div className="flex items-center gap-1.5 text-lg font-extrabold text-slate-900 dark:text-white sm:text-xl">
                  <Award className="h-4 w-4 text-amber-500 dark:text-amber-400" />
                  {mentoredCount}
                </div>
                <p className="mt-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  Students Mentored
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-lg font-extrabold text-slate-900 dark:text-white sm:text-xl">
                  <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  {totalViews}
                </div>
                <p className="mt-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  YouTube & Social Views
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-lg font-extrabold text-slate-900 dark:text-white sm:text-xl">
                  <Users className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
                  {subscribersCount}
                </div>
                <p className="mt-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  YouTube Subscribers
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-lg font-extrabold text-slate-900 dark:text-white sm:text-xl">
                  <Sparkles className="h-4 w-4 text-indigo-600 dark:text-cyan-300" />
                  {yearsExperience}
                </div>
                <p className="mt-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  Counseling Experience
                </p>
              </div>
            </div>
          </motion.div>

          {/* Right Interactive Photographic Showcase Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="relative min-w-0 lg:col-span-6"
          >
            <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white/90 p-3 shadow-2xl shadow-slate-900/15 backdrop-blur-xl dark:border-white/15 dark:bg-[#0B1221]/90 dark:shadow-blue-950/60">
              {/* Top Window Bar */}
              <div className="mb-2.5 flex items-center justify-between px-2">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  <span className="ml-2 flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    <MapPin className="h-3 w-3 text-blue-600 dark:text-cyan-400" />
                    {HERO_BACKDROPS[bgIndex].campus}
                  </span>
                </div>
                <button
                  onClick={() => setIsPlaying((p) => !p)}
                  aria-label="Toggle reel animation"
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200 dark:border-white/10 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-3 w-3 text-blue-600 dark:text-cyan-400" /> Live
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3 text-blue-600 dark:text-cyan-400" /> Paused
                    </>
                  )}
                </button>
              </div>

              {/* Photographic Reel Window */}
              <div className="relative h-[280px] overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10 sm:h-[320px]">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={REEL_CHAPTERS[reelIndex].image}
                    src={REEL_CHAPTERS[reelIndex].image}
                    alt={REEL_CHAPTERS[reelIndex].title}
                    initial={{ scale: 1.08, opacity: 0.4 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ opacity: 0.2 }}
                    transition={{ duration: 0.7 }}
                    className="h-full w-full object-cover"
                  />
                </AnimatePresence>

                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/20" />

                <div className="absolute inset-0 flex flex-col justify-between p-5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-slate-950/70 px-3 py-1 text-xs font-semibold text-cyan-200 backdrop-blur">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-400" />
                      {HERO_BACKDROPS[bgIndex].tag}
                    </span>
                    <button
                      onClick={() => setShowVideoModal(true)}
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-950 shadow-lg transition hover:scale-110 hover:bg-cyan-400"
                      title="Open Walkthrough Tour"
                    >
                      <Play className="h-4 w-4 fill-current" />
                    </button>
                  </div>

                  <div>
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={reelIndex}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        transition={{ duration: 0.35 }}
                        className="rounded-2xl border border-white/15 bg-slate-950/75 p-4 backdrop-blur-md"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                            {REEL_CHAPTERS[reelIndex].title}
                          </span>
                          <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                            {REEL_CHAPTERS[reelIndex].metric}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm leading-snug text-slate-100">
                          {REEL_CHAPTERS[reelIndex].caption}
                        </p>
                      </motion.div>
                    </AnimatePresence>

                    <div className="mt-3 flex gap-2">
                      {REEL_CHAPTERS.map((chap, idx) => (
                        <button
                          key={chap.title}
                          onClick={() => setReelIndex(idx)}
                          className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/25"
                          aria-label={`Reel chapter ${idx + 1}`}
                        >
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              idx === reelIndex
                                ? 'w-full bg-cyan-400'
                                : idx < reelIndex
                                ? 'w-full bg-cyan-400/60'
                                : 'w-0'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Floating Live Seat Allotment Ticker */}
              <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeCard}
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    transition={{ duration: 0.35 }}
                    className="flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500 dark:text-emerald-400" />
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          {LIVE_ALLOTMENTS[activeCard].college}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {LIVE_ALLOTMENTS[activeCard].student} •{' '}
                          {LIVE_ALLOTMENTS[activeCard].round}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                      {LIVE_ALLOTMENTS[activeCard].badge}
                    </span>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Interactive Campus Gallery Switcher Pills */}
              <div className="no-scrollbar mt-2.5 flex flex-nowrap gap-1.5 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible">
                {HERO_BACKDROPS.map((item, idx) => (
                  <button
                    key={item.short}
                    onClick={() => setBgIndex(idx)}
                    className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${
                      idx === bgIndex
                        ? 'bg-blue-600 text-white shadow-sm dark:bg-cyan-400 dark:text-slate-950'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10'
                    }`}
                  >
                    {item.short}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Interactive Video Tour Modal */}
      <AnimatePresence>
        {showVideoModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-white/15 dark:bg-[#0B1221] sm:p-6"
            >
              <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-white/10">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    How College Info Mentorship Works
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    3-step automated & mentor-verified seat allocation workflow
                  </p>
                </div>
                <button
                  onClick={() => setShowVideoModal(false)}
                  aria-label="Close walkthrough modal"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 space-y-3">
                {REEL_CHAPTERS.map((ch, idx) => (
                  <div
                    key={ch.title}
                    onClick={() => setReelIndex(idx)}
                    className={`flex cursor-pointer items-start gap-3.5 rounded-2xl border p-3.5 transition sm:items-center sm:gap-4 ${
                      reelIndex === idx
                        ? 'border-blue-500/50 bg-blue-50 dark:border-cyan-400/50 dark:bg-cyan-500/10'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-white/10 dark:bg-white/[0.02] dark:hover:bg-white/[0.05]'
                    }`}
                  >
                    <img
                      src={ch.image}
                      alt={ch.title}
                      className="h-14 w-16 shrink-0 rounded-xl object-cover sm:w-20"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {ch.title}
                        </span>
                        <span className="shrink-0 text-[11px] font-bold text-amber-600 dark:text-amber-300 sm:text-xs">
                          {ch.metric}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        {ch.caption}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap justify-end gap-3">
                <button
                  onClick={() => setShowVideoModal(false)}
                  className="min-h-[40px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:text-slate-300 dark:hover:bg-white/10"
                >
                  Close
                </button>
                <a
                  href="#courses"
                  onClick={() => setShowVideoModal(false)}
                  className="inline-flex min-h-[40px] items-center rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-2 text-xs font-bold text-white"
                >
                  View Counseling Plans
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
