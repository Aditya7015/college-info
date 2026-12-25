'use client';

import { Course } from '@/lib/api';
import { motion } from 'framer-motion';
import { ArrowRight, Check, Layers, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';

interface BundleBuilderProps {
  courses: Course[];
  onEnroll: (course: Course) => void;
}

const BOARD_CHOICES = [
  { key: 'josaa', label: 'JoSAA (IIT / NIT / IIIT)', price: 999 },
  { key: 'csab', label: 'CSAB Special Rounds', price: 799 },
  { key: 'jac-delhi', label: 'JAC Delhi (DTU / NSUT)', price: 799 },
  { key: 'aktu', label: 'AKTU / UPTAC', price: 599 },
  { key: 'ipu', label: 'IPU (GGSIPU)', price: 599 },
  { key: 'jac-chandigarh', label: 'JAC Chandigarh', price: 499 },
  { key: 'mpdte', label: 'MPDTE', price: 499 },
  { key: 'hstes', label: 'HSTES Haryana', price: 499 },
];

export function BundleBuilder({ courses, onEnroll }: BundleBuilderProps) {
  const [selected, setSelected] = useState<string[]>(['josaa', 'csab']);

  const toggle = (key: string) => {
    setSelected((prev) =>
      prev.includes(key)
        ? prev.length > 1
          ? prev.filter((k) => k !== key)
          : prev
        : [...prev, key],
    );
  };

  const summary = useMemo(() => {
    const hasJosaa = selected.includes('josaa');
    const hasCsab = selected.includes('csab');

    let rawTotal = selected.reduce((sum, key) => {
      const item = BOARD_CHOICES.find((b) => b.key === key);
      return sum + (item?.price ?? 0);
    }, 0);

    let bundleDiscount = 0;
    let recommendedCourse: Course | undefined;

    if (hasJosaa && hasCsab) {
      // Super Combo saves ₹299 on JoSAA + CSAB alone
      bundleDiscount += 299;
      recommendedCourse = courses.find((c) => c.slug === 'josaa-csab-super-combo');
    } else {
      const firstKey = selected[0];
      recommendedCourse =
        courses.find((c) => c.slug.includes(firstKey)) ?? courses[0];
    }

    if (selected.length >= 3) {
      bundleDiscount += 200;
    }

    const finalTotal = Math.max(499, rawTotal - bundleDiscount);
    return { rawTotal, bundleDiscount, finalTotal, recommendedCourse };
  }, [selected, courses]);

  return (
    <section
      id="bundle-builder"
      className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-6 shadow-[0_12px_40px_rgba(15,23,42,0.06)] dark:border-white/10 dark:bg-[#0B1221] sm:p-10">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-cyan-400">
              <Layers className="h-4 w-4" />
              Interactive Counseling Plan Builder
            </span>
            <h2 className="font-display mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
              Build Your Custom Counseling Stack
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Select the counseling rounds you are targeting. We automatically detect
              combo savings and match the smartest plan for you.
            </p>

            <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
              {BOARD_CHOICES.map((board) => {
                const active = selected.includes(board.key);
                return (
                  <motion.button
                    key={board.key}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => toggle(board.key)}
                    className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left transition ${
                      active
                        ? 'border-blue-600 bg-blue-50/90 shadow-sm dark:border-cyan-400/60 dark:bg-cyan-500/10'
                        : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-white/10 dark:bg-white/[0.02] dark:hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-md border text-xs transition ${
                          active
                            ? 'border-blue-600 bg-blue-600 text-white dark:border-cyan-400 dark:bg-cyan-400 dark:text-slate-950'
                            : 'border-slate-300 bg-white dark:border-white/20 dark:bg-transparent'
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </span>
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100 sm:text-sm">
                        {board.label}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      ₹{board.price}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Live Rolling Price & Recommendation Card */}
          <div className="rounded-3xl border border-blue-200/80 bg-gradient-to-br from-blue-50 via-white to-cyan-50 p-6 shadow-inner dark:border-cyan-500/25 dark:from-[#0F172A] dark:via-[#0B1221] dark:to-[#09152B] lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-blue-600/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:bg-cyan-400/15 dark:text-cyan-300">
                {selected.length} Board{selected.length > 1 ? 's' : ''} Selected
              </span>
              {summary.bundleDiscount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  <Sparkles className="h-3 w-3" />
                  Save ₹{summary.bundleDiscount}
                </span>
              )}
            </div>

            <div className="mt-5">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Recommended Best-Value Plan
              </p>
              <h3 className="font-display mt-1 text-xl font-bold text-slate-900 dark:text-white">
                {summary.recommendedCourse?.title ?? 'JoSAA + CSAB Super Combo'}
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Includes full preference order PDF, document verification check, and live
                round mentor support.
              </p>
            </div>

            <div className="mt-6 flex items-baseline justify-between border-t border-slate-200 pt-4 dark:border-white/10">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Estimated Stack Value
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <motion.span
                    key={summary.finalTotal}
                    initial={{ y: -8, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="font-display text-3xl font-extrabold text-slate-900 dark:text-white"
                  >
                    ₹{summary.recommendedCourse?.priceInr ?? summary.finalTotal}
                  </motion.span>
                  {summary.bundleDiscount > 0 && (
                    <span className="text-sm text-slate-400 line-through">
                      ₹{summary.rawTotal}
                    </span>
                  )}
                </div>
              </div>

              {summary.recommendedCourse && (
                <button
                  onClick={() => onEnroll(summary.recommendedCourse!)}
                  className="group inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-3 text-xs font-bold text-white shadow-lg shadow-blue-600/20 transition hover:brightness-110"
                >
                  Enroll Now
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
