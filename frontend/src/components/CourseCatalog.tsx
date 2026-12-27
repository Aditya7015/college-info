'use client';

import { Course } from '@/lib/api';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Flame,
  Heart,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

interface CourseCatalogProps {
  courses: Course[];
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onEnroll: (course: Course) => void;
  showControls?: boolean;
  showViewAllLink?: boolean;
  maxItems?: number;
}

const STYLE_IMAGES: Record<string, string> = {
  combo: '/images/iit-bombay.jpg',
  josaa: '/images/iit-kgp.jpg',
  csab: '/images/nit-rourkela.jpg',
  delhi: '/images/iit-delhi.jpg',
  state: '/images/nit-calicut.jpg',
};

const SLUG_IMAGES: Record<string, string> = {
  'josaa-csab-super-combo': '/images/iit-bombay.jpg',
  'josaa-complete-counseling': '/images/iit-kgp.jpg',
  'csab-special-rounds-pack': '/images/nit-trichy.jpg',
  'jac-delhi-premium': '/images/nsut-delhi.jpg',
  'ipu-ggsipu-choice-filling': '/images/iit-madras.jpg',
  'aktu-uptac-choice-filling-pro': '/images/nit-rourkela.jpg',
  'jac-chandigarh-counseling': '/images/nit-surathkal.jpg',
  'mpdte-engineering-counseling': '/images/nit-calicut.jpg',
  'hstes-haryana-counseling': '/images/nit-jamshedpur.jpg',
};

export function CourseCatalog({
  courses,
  savedIds,
  onToggleSave,
  onEnroll,
  showControls = false,
  showViewAllLink = true,
  maxItems,
}: CourseCatalogProps) {
  const [filter, setFilter] = useState<'all' | 'combo' | 'national' | 'delhi' | 'state'>('all');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'popular' | 'price-asc' | 'price-desc'>('popular');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = courses.filter((c) => {
      const slug = c.slug.toLowerCase();
      if (filter === 'combo') {
        if (!slug.includes('combo') && !c.isFeatured) return false;
      } else if (filter === 'national') {
        if (!slug.includes('josaa') && !slug.includes('csab')) return false;
      } else if (filter === 'delhi') {
        if (!slug.includes('jac-delhi') && !slug.includes('ipu')) return false;
      } else if (filter === 'state') {
        const isState =
          slug.includes('aktu') ||
          slug.includes('chandigarh') ||
          slug.includes('mpdte') ||
          slug.includes('hstes') ||
          (!slug.includes('josaa') &&
            !slug.includes('csab') &&
            !slug.includes('jac-delhi') &&
            !slug.includes('ipu'));
        if (!isState) return false;
      }

      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        (c.platform?.shortTag ?? '').toLowerCase().includes(q)
      );
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.priceInr - b.priceInr);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.priceInr - a.priceInr);
    }
    return [...list].sort((a, b) => {
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });
  }, [courses, filter, query, sortBy]);

  const displayedCourses = useMemo(
    () => (maxItems ? filtered.slice(0, maxItems) : filtered),
    [filtered, maxItems],
  );

  return (
    <section id="courses" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      {/* Header + Guarantee Bar */}
      <div className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600/10 px-3 py-1 text-xs font-extrabold uppercase tracking-widest text-blue-700 dark:bg-cyan-400/15 dark:text-cyan-300">
              <Tag className="h-3.5 w-3.5" />
              Official Counseling Plans & Combos
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              0% Fee Direct UPI • 5,000+ Mentored
            </span>
          </div>
          <h2 className="font-display mt-2.5 text-3xl font-extrabold text-slate-900 dark:text-white sm:text-4xl">
            Pick Your Dream College Counseling Plan
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            Every plan includes a custom rank-verified choice-filling order PDF, document
            verification review, and round-by-round WhatsApp mentor guidance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {showViewAllLink && (
            <Link
              href="/courses"
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100 dark:border-cyan-400/30 dark:bg-cyan-500/10 dark:text-cyan-300"
            >
              Open Full Catalog Page
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* Filter Pills + Optional Search & Sort */}
      <div className="mb-8 flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm dark:border-white/10 dark:bg-white/[0.03] sm:flex-wrap sm:overflow-visible">
          {[
            { id: 'all', label: `All Plans (${courses.length})` },
            { id: 'combo', label: 'Popular & Combos' },
            { id: 'national', label: 'JoSAA & CSAB' },
            { id: 'delhi', label: 'JAC Delhi & IPU' },
            { id: 'state', label: 'State Boards' },
          ].map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id as typeof filter)}
                className={`relative min-h-[40px] shrink-0 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'text-white dark:text-slate-950'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="course-filter-pill"
                    transition={{ type: 'spring', bounce: 0.25, duration: 0.4 }}
                    className="absolute inset-0 rounded-xl bg-blue-600 shadow dark:bg-cyan-400"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {showControls && (
          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-60">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search JoSAA, CSAB, AKTU..."
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs font-medium text-slate-900 shadow-sm outline-none focus:border-blue-500 dark:border-white/15 dark:bg-white/[0.04] dark:text-white"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sort courses"
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm outline-none dark:border-white/15 dark:bg-[#0B1221] dark:text-slate-200 sm:w-auto"
            >
              <option value="popular">Sort: Recommended</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center dark:border-white/10 dark:bg-[#0B1221]">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            No counseling plans matched your search.
          </p>
          <button
            onClick={() => {
              setFilter('all');
              setQuery('');
            }}
            className="mt-3 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <motion.div layout className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence>
            {displayedCourses.map((course, idx) => {
              let features: string[] = [];
              try {
                features = JSON.parse(course.featuresJson);
              } catch {
                features = [];
              }
              const savings = Math.max(0, course.originalPriceInr - course.priceInr);
              const discount =
                course.originalPriceInr > course.priceInr
                  ? Math.round((savings / course.originalPriceInr) * 100)
                  : 0;
              const bgImage =
                SLUG_IMAGES[course.slug] ??
                STYLE_IMAGES[course.thumbnailStyle] ??
                STYLE_IMAGES.josaa;
              const isSaved = savedIds.includes(course.id);
              const hideExtraOnMobile =
                Boolean(showViewAllLink && maxItems) &&
                filter === 'all' &&
                !query.trim() &&
                idx >= 3;

              return (
                <motion.div
                  layout
                  key={course.id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  whileHover={{ y: -5 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                  className={`group relative ${
                    hideExtraOnMobile ? 'hidden md:flex' : 'flex'
                  } flex-col overflow-hidden rounded-3xl border bg-white shadow-[0_10px_30px_rgba(15,23,42,0.06)] transition hover:shadow-2xl dark:bg-[#0B1221] ${
                    course.isFeatured
                      ? 'border-blue-500/50 ring-2 ring-blue-500/15 dark:border-cyan-400/50 dark:ring-cyan-400/20'
                      : 'border-slate-200/90 hover:border-blue-300 dark:border-white/10 dark:hover:border-white/25'
                  }`}
                >
                  {/* Photographic Campus Artwork Header */}
                  <div className="relative h-40 overflow-hidden p-5">
                    <img
                      src={bgImage}
                      alt={course.title}
                      className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/60 to-slate-950/35" />

                    <div className="relative z-10 flex items-start justify-between gap-2">
                      <span className="rounded-full border border-white/25 bg-black/50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur">
                        {course.platform?.shortTag ?? 'Multi-Board Combo'}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {course.badge && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-950 shadow">
                            <Flame className="h-3 w-3" />
                            {course.badge}
                          </span>
                        )}

                        <motion.button
                          whileTap={{ scale: 1.35 }}
                          onClick={() => onToggleSave(course.id)}
                          aria-label={`Shortlist ${course.title}`}
                          title={isSaved ? 'Remove from shortlist' : 'Shortlist plan'}
                          className="flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur transition hover:bg-black/70"
                        >
                          <Heart
                            className={`h-4 w-4 transition ${
                              isSaved
                                ? 'scale-110 fill-rose-500 text-rose-500'
                                : 'text-white'
                            }`}
                          />
                        </motion.button>
                      </div>
                    </div>

                    <div className="relative z-10 mt-8 flex items-end justify-between gap-2">
                      <div className="flex items-baseline gap-2">
                        <span className="font-display text-3xl font-extrabold text-white">
                          ₹{course.priceInr}
                        </span>
                        {discount > 0 && (
                          <>
                            <span className="text-sm text-slate-300 line-through">
                              ₹{course.originalPriceInr}
                            </span>
                            <span className="rounded-md bg-emerald-500/25 px-1.5 py-0.5 text-[11px] font-bold text-emerald-300 backdrop-blur">
                              {discount}% OFF
                            </span>
                          </>
                        )}
                      </div>
                      {savings > 0 && (
                        <span className="rounded-lg bg-white/15 px-2 py-0.5 text-[10px] font-bold text-amber-200 backdrop-blur">
                          Save ₹{savings}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Body */}
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <Users className="h-3.5 w-3.5" />
                        {(course._count?.enrollments ?? 0) > 0
                          ? `${course._count?.enrollments}+ Enrolled This Cycle`
                          : 'Priority Mentor Slot Open'}
                      </span>
                      <span>Instant PDF + Call</span>
                    </div>

                    <h3 className="font-display mt-2 text-xl font-bold text-slate-900 dark:text-white">
                      <Link
                        href={`/courses/${course.slug}`}
                        className="hover:text-blue-600 dark:hover:text-cyan-400"
                      >
                        {course.title}
                      </Link>
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {course.subtitle}
                    </p>

                    <ul className="mt-4 flex-1 space-y-2 border-t border-slate-100 pt-4 dark:border-white/5">
                      {features.map((feat) => (
                        <li
                          key={feat}
                          className="flex items-start gap-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300"
                        >
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-cyan-400" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-6 space-y-2">
                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        onClick={() => onEnroll(course)}
                        className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition ${
                          course.isFeatured
                            ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg shadow-blue-600/20 hover:brightness-110'
                            : 'border border-slate-200 bg-slate-900 text-white hover:bg-blue-600 dark:border-white/15 dark:bg-white/10 dark:hover:bg-white dark:hover:text-slate-950'
                        }`}
                      >
                        <Sparkles className="h-4 w-4" />
                        Enroll Now • ₹{course.priceInr}
                        <ArrowUpRight className="h-4 w-4" />
                      </motion.button>

                      <Link
                        href={`/courses/${course.slug}`}
                        className="inline-flex min-h-[40px] w-full items-center justify-center gap-1 rounded-xl border border-slate-200/80 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-blue-600 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-cyan-300"
                      >
                        View Plan Syllabus & Timeline
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Prominent Bottom View All Courses Redirect CTA */}
      {showViewAllLink && (
        <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-3xl border border-blue-200/80 bg-gradient-to-r from-blue-50 via-white to-cyan-50 p-5 text-center shadow-sm dark:border-cyan-500/25 dark:from-[#0B1221] dark:via-[#0E172A] dark:to-[#09152B] sm:mt-10 sm:flex-row sm:p-6 sm:text-left">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-cyan-300">
              {courses.length} Active Counseling Plans Available
            </p>
            <h3 className="font-display mt-1 text-lg font-bold text-slate-900 dark:text-white">
              Explore All Courses, State Boards &amp; Combos
            </h3>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Open the full courses catalog to compare JoSAA, CSAB, AKTU, JAC Delhi, IPU &amp; state plans.
            </p>
          </div>
          <Link
            href="/courses"
            className="group inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-cyan-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:scale-[1.02] hover:brightness-110 sm:w-auto"
          >
            View All Courses ({courses.length})
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      )}
    </section>
  );
}
