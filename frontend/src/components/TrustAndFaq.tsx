'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  Quote,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useState } from 'react';

const COMPARISON = {
  without: {
    badge: 'Common Mistakes Students Make',
    title: 'DIY Choice Filling Without Data',
    points: [
      'Putting low-placement branches above top NIT/IIIT options by mistake',
      'Missing CSAB Special Round rules and accidentally losing a JoSAA seat',
      'Using outdated 2-year-old cutoff PDFs instead of round-by-round trends',
      'Getting stuck in document discrepancy rejections during online reporting',
    ],
  },
  with: {
    badge: 'College Info Mentorship Advantage',
    title: 'Precision Rank-to-Seat Strategy',
    points: [
      'Custom 100+ option choice-filling order ranked by placement & cutoff safety',
      'Risk-free Freeze / Float / Slide & CSAB vacant-seat rescue roadmap',
      'Verified category, EWS & income certificate check before locking',
      'Direct WhatsApp & 1-on-1 call guidance across all rounds till reporting',
    ],
  },
};

const STORIES = [
  {
    name: 'Aarav Sharma',
    rank: 'JEE Main CRL 28,450',
    outcome: 'NIT Kurukshetra (ECE) via JoSAA + CSAB',
    quote:
      'I was about to freeze a lower branch in Round 3. College Info restructured my float strategy and helped me upgrade by 14 preferences.',
  },
  {
    name: 'Riya Malhotra',
    rank: 'JEE Main CRL 41,200',
    outcome: 'DTU Delhi (Mechanical) via JAC Delhi',
    quote:
      'The choice-filling PDF took away all panic for both me and my parents. Every deadline and physical verification doc was crystal clear.',
  },
  {
    name: 'Harsh Vardhan',
    rank: 'JEE Main CRL 78,600',
    outcome: 'IET Lucknow (CSE) via AKTU UPTAC',
    quote:
      'Most people waste ranks below 70k. Their AKTU + CSAB combo plan got me a top government CSE seat without paying any donation.',
  },
];

const FAQS = [
  {
    q: 'How soon do I get my personalized choice-filling order after enrolling?',
    a: 'Within 12–24 hours of UPI UTR verification, your dedicated mentor connects on WhatsApp, reviews your exact CRL/category rank and home state, and shares your custom preference order PDF.',
  },
  {
    q: 'Why does College Info use direct 0% fee UPI instead of third-party gateways?',
    a: 'Traditional payment gateways charge extra convenience and platform fees. Direct UPI lets us keep counseling plans affordable (starting ₹499) with zero hidden charges.',
  },
  {
    q: 'Should I take JoSAA alone or the JoSAA + CSAB Super Combo?',
    a: 'If your JEE Main CRL is between 25,000 and 1,50,000, the JoSAA + CSAB Super Combo is strongly recommended because major branch upgrades happen in CSAB Special Rounds.',
  },
  {
    q: 'Can you help with multiple state counselings like AKTU, JAC Delhi, and IPU together?',
    a: 'Yes! Use the Interactive Plan Builder above or request a callback—we help you run national and state counselings in parallel without missing refund or withdrawal windows.',
  },
];

export function TrustAndFaq() {
  const [mode, setMode] = useState<'with' | 'without'>('with');
  const [openFaq, setOpenFaq] = useState<number>(0);

  return (
    <section id="faq" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      {/* Interactive Before vs After Comparison */}
      <div className="mb-14 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-[0_12px_40px_rgba(15,23,42,0.05)] dark:border-white/10 dark:bg-[#0B1221] sm:p-10">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-cyan-400">
              <ShieldCheck className="h-4 w-4" />
              Why Students & Parents Trust Us
            </span>
            <h2 className="font-display mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
              Compare DIY Guessing vs. Guided Choice Filling
            </h2>
          </div>

          <div className="inline-flex rounded-2xl border border-slate-200 bg-slate-100 p-1 dark:border-white/10 dark:bg-white/5">
            <button
              onClick={() => setMode('without')}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                mode === 'without'
                  ? 'bg-rose-600 text-white shadow'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              Without Guidance
            </button>
            <button
              onClick={() => setMode('with')}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                mode === 'with'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              With College Info
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={mode}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className={`mt-6 rounded-2xl border p-6 ${
              mode === 'with'
                ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-500/10'
                : 'border-rose-200 bg-rose-50/70 dark:border-rose-500/30 dark:bg-rose-500/10'
            }`}
          >
            <p
              className={`text-xs font-extrabold uppercase tracking-wider ${
                mode === 'with'
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : 'text-rose-700 dark:text-rose-300'
              }`}
            >
              {COMPARISON[mode].badge}
            </p>
            <h3 className="font-display mt-1 text-xl font-bold text-slate-900 dark:text-white">
              {COMPARISON[mode].title}
            </h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {COMPARISON[mode].points.map((pt) => (
                <div
                  key={pt}
                  className="flex items-start gap-2.5 rounded-xl bg-white/80 p-3.5 text-xs font-medium text-slate-700 shadow-sm dark:bg-black/25 dark:text-slate-200"
                >
                  {mode === 'with' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  )}
                  <span>{pt}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Verified Student Outcomes + Interactive FAQ Accordion */}
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="min-w-0 space-y-4 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-300">
              <Star className="h-4 w-4 fill-current" />
              Student Outcomes
            </span>
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 lg:hidden">
              Swipe left / right →
            </span>
          </div>
          <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Real Rank Upgrades From Our Community
          </h3>

          <div className="no-scrollbar flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2 lg:block lg:space-y-3.5 lg:overflow-visible lg:pb-0">
            {STORIES.map((story) => (
              <div
                key={story.name}
                className="w-[84vw] max-w-[330px] shrink-0 snap-start rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0B1221] lg:w-auto lg:max-w-none"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 dark:text-white">
                      {story.name}
                    </p>
                    <p className="text-xs font-semibold text-blue-600 dark:text-cyan-400">
                      {story.outcome}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                    {story.rank}
                  </span>
                </div>
                <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  <Quote className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  <span>“{story.quote}”</span>
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-cyan-400">
            <HelpCircle className="h-4 w-4" />
            Frequently Asked Questions
          </span>
          <h3 className="font-display mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            Everything Parents & Students Ask
          </h3>

          <div className="mt-5 space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#0B1221]"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
                  >
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-blue-600 dark:text-cyan-400' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        className="overflow-hidden"
                      >
                        <p className="border-t border-slate-100 px-5 py-3.5 text-xs leading-relaxed text-slate-600 dark:border-white/5 dark:text-slate-300">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
