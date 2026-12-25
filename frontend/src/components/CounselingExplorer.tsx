'use client';

import { CounselingPlatform, Course } from '@/lib/api';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Calendar, CheckCircle2, Compass } from 'lucide-react';
import { useState } from 'react';

interface CounselingExplorerProps {
  platforms: CounselingPlatform[];
  onSelectCourse: (course: Course) => void;
}

export function CounselingExplorer({
  platforms,
  onSelectCourse,
}: CounselingExplorerProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>(
    platforms[0]?.slug ?? 'josaa',
  );

  const activePlatform =
    platforms.find((p) => p.slug === selectedSlug) ?? platforms[0];

  if (!activePlatform) return null;

  let timeline: Array<{ phase: string; window: string }> = [];
  try {
    timeline = JSON.parse(activePlatform.timelineJson);
  } catch {
    timeline = [];
  }

  return (
    <section id="counselings" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-cyan-400">
            <Compass className="h-4 w-4" />
            Interactive Counseling Explorer
          </span>
          <h2 className="font-display mt-2 text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl">
            Every Major Engineering Counseling Covered
          </h2>
        </div>
        <p className="max-w-md text-sm text-slate-600 dark:text-slate-400">
          Switch between national and state boards to inspect eligibility, round timelines,
          and dedicated choice-filling plans.
        </p>
      </div>

      {/* Animated Platform Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
        {platforms.map((platform) => {
          const isSelected = platform.slug === activePlatform.slug;
          return (
            <button
              key={platform.id}
              onClick={() => setSelectedSlug(platform.slug)}
              className={`relative rounded-xl px-4 py-2.5 text-xs font-semibold transition sm:text-sm ${
                isSelected
                  ? 'text-white'
                  : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {isSelected && (
                <motion.span
                  layoutId="active-platform-pill"
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.45 }}
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 shadow-lg shadow-blue-500/20"
                />
              )}
              <span className="relative z-10">{platform.shortTag}</span>
            </button>
          );
        })}
      </div>

      {/* Active Platform Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activePlatform.id}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -14 }}
          transition={{ duration: 0.28 }}
          className="mt-6 grid gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#0B1221]/90 lg:grid-cols-12 lg:p-8"
        >
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-bold text-blue-700 dark:border-white/10 dark:bg-white/5 dark:text-cyan-300">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: activePlatform.accentColor }}
              />
              {activePlatform.badgeText}
            </div>

            <h3 className="font-display mt-3 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
              {activePlatform.name}
            </h3>

            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
              {activePlatform.description}
            </p>

            <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.03]">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Eligibility & Criteria
              </p>
              <p className="mt-1 flex items-start gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500 dark:text-emerald-400" />
                {activePlatform.eligibility}
              </p>
            </div>

            {activePlatform.courses && activePlatform.courses.length > 0 && (
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {activePlatform.courses.map((course) => (
                  <button
                    key={course.id}
                    onClick={() => onSelectCourse(course)}
                    className="group inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-600 dark:bg-white dark:text-slate-950 dark:hover:bg-cyan-300"
                  >
                    <span>
                      Enroll: {course.title} (₹{course.priceInr})
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-white/10 dark:bg-white/[0.02] lg:col-span-5">
            <div className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Calendar className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
              Typical Counseling Timeline
            </div>
            <div className="space-y-3.5">
              {timeline.map((step, i) => (
                <div key={step.phase} className="flex items-start gap-3">
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-blue-500/30 bg-blue-500/10 text-xs font-bold text-blue-700 dark:border-cyan-400/40 dark:bg-cyan-500/15 dark:text-cyan-300">
                    {i + 1}
                  </div>
                  <div className="flex-1 border-b border-slate-200 pb-2.5 last:border-none dark:border-white/5">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {step.phase}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {step.window}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
