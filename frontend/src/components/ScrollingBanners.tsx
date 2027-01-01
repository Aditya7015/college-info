'use client';

import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Compass, Flame, Pause, Play, ShieldCheck, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

const SPOTLIGHT_CARDS = [
  {
    badge: 'MOST POPULAR',
    title: 'JoSAA + CSAB Dual Strategy',
    subtitle: 'Secure IITs, NITs & IIITs across Rounds 1–5 plus CSAB Special vacant seats.',
    metric: 'Save ₹1,500 on Combo',
    image: '/images/nit-trichy.jpg',
    href: '/courses/josaa-csab-super-combo',
    gradient: 'from-blue-600/85 via-slate-950/60 to-slate-950/90',
  },
  {
    badge: 'DELHI QUOTA',
    title: 'JAC Delhi & IPU Blueprint',
    subtitle: 'Precision choice order for DTU, NSUT, IIIT-D, IGDTUW, USICT & MAIT.',
    metric: '85% Delhi • 15% Outside',
    image: '/images/nsut-delhi.jpg',
    href: '/courses/jac-delhi-premium',
    gradient: 'from-indigo-600/85 via-slate-950/60 to-slate-950/90',
  },
  {
    badge: 'STATE BOARDS',
    title: 'AKTU, MPDTE & HSTES Pack',
    subtitle: 'Unlock IET Lucknow, SGSITS Indore & YMCA Faridabad with zero guesswork.',
    metric: 'Starts at ₹499 (0% Fee)',
    image: '/images/nit-surathkal.jpg',
    href: '/courses',
    gradient: 'from-emerald-600/85 via-slate-950/60 to-slate-950/90',
  },
];

const CAMPUS_BANNERS = [
  {
    title: 'IIT Bombay & Top IITs',
    subtitle: 'JoSAA Round 1–5 Priority Choice Sheet',
    tag: 'JoSAA PASS',
    image: '/images/iit-bombay.jpg',
    accent: 'from-blue-700/85 to-indigo-950/90',
  },
  {
    title: 'NIT Trichy & Top NITs',
    subtitle: 'CSE / ECE Cutoff Matrix (2022–2026)',
    tag: 'NIRF TOP NIT',
    image: '/images/nit-trichy.jpg',
    accent: 'from-cyan-700/85 to-slate-950/90',
  },
  {
    title: 'IIT Madras & South IITs',
    subtitle: 'Branch vs Campus Placement ROI Guide',
    tag: 'IIT STRATEGY',
    image: '/images/iit-madras.jpg',
    accent: 'from-emerald-700/85 to-teal-950/90',
  },
  {
    title: 'NIT Rourkela & 31 NITs',
    subtitle: 'CSAB Special Vacant Seat Rescue Plan',
    tag: 'CSAB SPECIAL',
    image: '/images/nit-rourkela.jpg',
    accent: 'from-amber-600/85 to-orange-950/90',
  },
  {
    title: 'IIT Kharagpur & IIT Delhi',
    subtitle: 'Dual Degree & Interdisciplinary Picks',
    tag: 'SUPER COMBO',
    image: '/images/iit-kgp.jpg',
    accent: 'from-sky-700/85 to-blue-950/90',
  },
  {
    title: 'NSUT • DTU • IPU Delhi',
    subtitle: 'Spot Round & Sliding Priority Order',
    tag: 'JAC DELHI & IPU',
    image: '/images/nsut-delhi.jpg',
    accent: 'from-purple-700/85 to-slate-950/90',
  },
  {
    title: 'NITK Surathkal & IIITs',
    subtitle: '30k–1.5L Rank Conversion Playbook',
    tag: 'SEAT RESCUE',
    image: '/images/nit-surathkal.jpg',
    accent: 'from-teal-700/85 to-slate-950/90',
  },
  {
    title: 'NIT Calicut & State Govt',
    subtitle: 'AKTU, JAC CHD, MPDTE & HSTES Plans',
    tag: '8 BOARDS',
    image: '/images/nit-calicut.jpg',
    accent: 'from-rose-700/85 to-slate-950/90',
  },
];

const ANNOUNCEMENT_PILLS = [
  '5,000+ Students Mentored to Dream Engineering Colleges',
  '6 Lakh+ Views Across YouTube, Instagram & LinkedIn',
  'JoSAA + CSAB Super Combo Live — 50% Launch Offer',
  '0% Gateway Charges — Pay Direct via UPI QR',
  '14,000+ YouTube Community Backing College Info',
  'Custom 100+ College Preference Order PDF Included',
];

export function ScrollingBanners() {
  const [paused, setPaused] = useState(false);

  return (
    <section
      id="highlights"
      className="relative overflow-hidden border-b border-slate-200/80 bg-white py-12 dark:border-white/10 dark:bg-[#070D1C]"
    >
      {/* Subtle Ambient Brand Glow */}
      <div className="pointer-events-none absolute -left-24 top-0 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl dark:bg-cyan-500/10" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-64 w-64 rounded-full bg-amber-400/10 blur-3xl dark:bg-indigo-500/10" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                <Flame className="h-3.5 w-3.5" />
                Live Admissions 2026–27
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                India’s Emerging Counseling Brand
              </span>
            </div>
            <h2 className="font-display mt-2 text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
              Target Campuses & Live Counseling Highlights
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setPaused((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              {paused ? 'Resume Reel' : 'Pause'}
            </button>
            <Link
              href="/courses"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-600 dark:bg-white dark:text-slate-950 dark:hover:bg-cyan-300"
            >
              Explore All Plans
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* 3-Card Emerging Brand Spotlight Grid (Horizontal Swipe on Mobile) */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="no-scrollbar mb-8 flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:pb-0"
        >
          {SPOTLIGHT_CARDS.map((card, i) => (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: i * 0.08 }}
              whileHover={{ y: -4 }}
              className="w-[82vw] max-w-[320px] shrink-0 snap-start md:w-auto md:max-w-none"
            >
              <Link
                href={card.href}
                className="group relative block h-48 overflow-hidden rounded-3xl border border-slate-200 shadow-md transition hover:shadow-2xl dark:border-white/15"
              >
                <img
                  src={card.image}
                  alt={card.title}
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                />
                <div
                  className={`absolute inset-0 bg-gradient-to-t ${card.gradient} transition duration-500`}
                />
                <div className="absolute inset-0 flex flex-col justify-between p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-950 shadow">
                      {card.badge}
                    </span>
                    <span className="rounded-full border border-white/25 bg-black/40 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur">
                      {card.metric}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display flex items-center justify-between text-lg font-extrabold text-white">
                      <span>{card.title}</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-200">
                      {card.subtitle}
                    </p>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* Row 1: Photographic Campus Banners Scrolling Left */}
      <div className="marquee-track relative flex overflow-hidden">
        <div
          style={{ animationPlayState: paused ? 'paused' : 'running' }}
          className="animate-marquee-left flex shrink-0 gap-5 pr-5 will-change-transform"
        >
          {[...CAMPUS_BANNERS, ...CAMPUS_BANNERS].map((banner, idx) => (
            <a
              key={`${banner.title}-${idx}`}
              href="#courses"
              className="group relative h-44 w-72 shrink-0 overflow-hidden rounded-2xl border border-slate-200 shadow-md transition duration-300 hover:-translate-y-1.5 hover:shadow-2xl dark:border-white/15 sm:h-48 sm:w-80"
            >
              <img
                src={banner.image}
                alt={banner.title}
                loading="lazy"
                className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
              />
              <div
                className={`absolute inset-0 bg-gradient-to-t ${banner.accent} via-slate-950/35 to-transparent`}
              />
              <div className="absolute inset-0 flex flex-col justify-between p-4">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-950 shadow">
                    {banner.tag}
                  </span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white opacity-0 backdrop-blur transition group-hover:opacity-100">
                    <Compass className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-white">
                    {banner.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-200">{banner.subtitle}</p>
                </div>
              </div>
            </a>
          ))}
        </div>
      </div>

      {/* Row 2: Announcement & Brand Proof Highlights Scrolling Right */}
      <div className="marquee-track relative mt-5 flex overflow-hidden">
        <div
          style={{ animationPlayState: paused ? 'paused' : 'running' }}
          className="animate-marquee-right flex shrink-0 gap-3.5 pr-3.5 will-change-transform"
        >
          {[...ANNOUNCEMENT_PILLS, ...ANNOUNCEMENT_PILLS].map((item, idx) => (
            <Link
              key={`${item}-${idx}`}
              href="/courses"
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-blue-400 hover:bg-blue-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:border-cyan-400/50 dark:hover:bg-cyan-500/10"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-500 dark:text-cyan-400" />
              <span>{item}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
