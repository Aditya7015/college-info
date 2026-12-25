'use client';

import { CheckoutModal } from '@/components/CheckoutModal';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { Course } from '@/lib/api';
import { useStoreData } from '@/lib/useStoreData';
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Flame,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';

const STYLE_IMAGES: Record<string, string> = {
  combo: '/images/iit-bombay.jpg',
  josaa: '/images/iit-kgp.jpg',
  csab: '/images/nit-rourkela.jpg',
  delhi: '/images/nsut-delhi.jpg',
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

function CourseDetailContent() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? '';

  const {
    courses,
    platforms,
    settings,
    savedIds,
    loading,
    stats,
    socials,
  } = useStoreData();
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const course = useMemo(
    () => courses.find((c) => c.slug === slug) ?? null,
    [courses, slug],
  );

  const matchedPlatform = useMemo(() => {
    if (!course) return null;
    return (
      platforms.find((p) => p.id === course.platformId) ??
      platforms.find((p) => course.slug.includes(p.slug)) ??
      null
    );
  }, [course, platforms]);

  const relatedCourses = useMemo(
    () => courses.filter((c) => c.slug !== slug).slice(0, 3),
    [courses, slug],
  );

  const parseFeatures = (c: Course) => {
    try {
      return JSON.parse(c.featuresJson) as string[];
    } catch {
      return [];
    }
  };

  const parseTimeline = () => {
    if (!matchedPlatform) return [];
    try {
      return JSON.parse(matchedPlatform.timelineJson) as Array<{
        phase: string;
        window: string;
      }>;
    } catch {
      return [];
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FC] text-slate-900 dark:bg-[#060B18] dark:text-slate-100">
      <Navbar
        subscribersCount={stats.subscribersCount}
        totalViews={stats.totalViews}
        mentoredCount={stats.mentoredStudents}
        youtubeUrl={socials.youtubeUrl}
        savedCount={savedIds.length}
      />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/courses"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 transition hover:text-blue-600 dark:text-slate-400 dark:hover:text-cyan-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to All Counseling Plans
        </Link>

        {loading ? (
          <div className="py-16 text-center text-sm text-slate-500">
            Loading plan details...
          </div>
        ) : !course ? (
          <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-10 text-center dark:border-white/10 dark:bg-[#0B1221]">
            <h1 className="font-display text-2xl font-bold">Plan Not Found</h1>
            <p className="mt-2 text-sm text-slate-500">
              This counseling plan may have been updated or moved.
            </p>
            <Link
              href="/courses"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white"
            >
              Browse Active Plans
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-6 grid gap-8 lg:grid-cols-12">
              {/* Left Syllabus & Overview */}
              <div className="space-y-6 lg:col-span-8">
                <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#0B1221]">
                  <div className="relative h-56 overflow-hidden">
                    <img
                      src={
                        SLUG_IMAGES[course.slug] ??
                        STYLE_IMAGES[course.thumbnailStyle] ??
                        STYLE_IMAGES.josaa
                      }
                      alt={course.title}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent" />
                    <div className="absolute bottom-5 left-6 right-6">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur">
                          {course.platform?.shortTag ?? 'Multi-Board Counseling'}
                        </span>
                        {course.badge && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-[10px] font-extrabold uppercase text-slate-950">
                            <Flame className="h-3 w-3" />
                            {course.badge}
                          </span>
                        )}
                      </div>
                      <h1 className="font-display mt-3 text-2xl font-extrabold text-white sm:text-4xl">
                        {course.title}
                      </h1>
                    </div>
                  </div>

                  <div className="p-6 sm:p-8">
                    <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 sm:text-base">
                      {course.subtitle}
                    </p>

                    <h2 className="font-display mt-7 text-lg font-bold text-slate-900 dark:text-white">
                      What You Get Inside This Counseling Plan
                    </h2>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {parseFeatures(course).map((feat) => (
                        <div
                          key={feat}
                          className="flex items-start gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs font-medium text-slate-800 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-200"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {matchedPlatform && (
                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#0B1221] sm:p-8">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-cyan-400">
                      <Calendar className="h-4 w-4" />
                      {matchedPlatform.name} Schedule & Eligibility
                    </div>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                      {matchedPlatform.description}
                    </p>
                    <p className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-200">
                      Eligibility: {matchedPlatform.eligibility}
                    </p>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      {parseTimeline().map((step, i) => (
                        <div
                          key={step.phase}
                          className="flex items-start gap-3 rounded-xl border border-slate-200/80 p-3 dark:border-white/10"
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600/10 text-xs font-bold text-blue-700 dark:bg-cyan-500/15 dark:text-cyan-300">
                            {i + 1}
                          </span>
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">
                              {step.phase}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {step.window}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Sticky Checkout Card */}
              <div className="lg:col-span-4">
                <div className="sticky top-28 rounded-3xl border border-blue-200 bg-white p-6 shadow-xl dark:border-cyan-500/30 dark:bg-[#0B1221]">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    0% Gateway Fee • Direct UPI QR
                  </span>

                  <div className="mt-4 flex items-baseline gap-2.5">
                    <span className="font-display text-4xl font-extrabold text-slate-900 dark:text-white">
                      ₹{course.priceInr}
                    </span>
                    {course.originalPriceInr > course.priceInr && (
                      <>
                        <span className="text-base text-slate-400 line-through">
                          ₹{course.originalPriceInr}
                        </span>
                        <span className="rounded-lg bg-emerald-500/15 px-2 py-0.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                          Save ₹{course.originalPriceInr - course.priceInr}
                        </span>
                      </>
                    )}
                  </div>

                  <button
                    onClick={() => setCheckoutOpen(true)}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:brightness-110"
                  >
                    <Sparkles className="h-4 w-4" />
                    Enroll Now via UPI
                    <ArrowUpRight className="h-4 w-4" />
                  </button>

                  <ul className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-xs text-slate-600 dark:border-white/10 dark:text-slate-300">
                    <li>• {stats.mentoredStudents} Students Mentored to Dream Colleges</li>
                    <li>• Custom 100+ College Preference Sheet PDF</li>
                    <li>• Freeze / Float / Slide & Document Verification</li>
                    <li>• Support WhatsApp: {settings.support_whatsapp ?? '+91 98765 43210'}</li>
                  </ul>
                </div>
              </div>
            </div>

            {relatedCourses.length > 0 && (
              <section className="mt-14">
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  Other Popular Counseling Plans
                </h2>
                <div className="mt-5 grid gap-5 md:grid-cols-3">
                  {relatedCourses.map((rc) => (
                    <Link
                      key={rc.id}
                      href={`/courses/${rc.slug}`}
                      className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-blue-400 dark:border-white/10 dark:bg-[#0B1221]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase text-blue-600 dark:text-cyan-400">
                          {rc.platform?.shortTag ?? 'Combo'}
                        </span>
                        <span className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                          ₹{rc.priceInr}
                        </span>
                      </div>
                      <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                        {rc.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                        {rc.subtitle}
                      </p>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <Footer
        subscribersCount={stats.subscribersCount}
        totalViews={stats.totalViews}
        mentoredCount={stats.mentoredStudents}
        supportWhatsapp={settings.support_whatsapp}
        supportEmail={settings.support_email}
        youtubeUrl={socials.youtubeUrl}
        instagramUrl={socials.instagramUrl}
        facebookUrl={socials.facebookUrl}
        linkedinUrl={socials.linkedinUrl}
      />

      {checkoutOpen && course && (
        <CheckoutModal course={course} onClose={() => setCheckoutOpen(false)} />
      )}
    </div>
  );
}

export default function CourseDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8F9FC] p-12 text-center text-sm text-slate-500 dark:bg-[#060B18] dark:text-slate-400">
          Loading counseling plan...
        </div>
      }
    >
      <CourseDetailContent />
    </Suspense>
  );
}
