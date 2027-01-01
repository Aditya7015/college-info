'use client';

import { BundleBuilder } from '@/components/BundleBuilder';
import { CheckoutModal } from '@/components/CheckoutModal';
import { CourseCatalog } from '@/components/CourseCatalog';
import { Footer } from '@/components/Footer';
import { HeroSection } from '@/components/HeroSection';
import { LeadSection } from '@/components/LeadSection';
import { Navbar } from '@/components/Navbar';
import { ReviewsSection } from '@/components/ReviewsSection';
import { ScrollingBanners } from '@/components/ScrollingBanners';
import { TrustAndFaq } from '@/components/TrustAndFaq';
import { Course } from '@/lib/api';
import { useStoreData } from '@/lib/useStoreData';
import { ArrowRight, Calculator, Compass, Smartphone } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

export default function HomePage() {
  const {
    courses,
    settings,
    savedIds,
    toggleSave,
    loading,
    stats,
    socials,
  } = useStoreData();
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [showVideoModal, setShowVideoModal] = useState(false);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F8FAFC] text-slate-900 transition-colors duration-300 dark:bg-[#060B18] dark:text-slate-100">
      <Navbar
        subscribersCount={stats.subscribersCount}
        totalViews={stats.totalViews}
        mentoredCount={stats.mentoredStudents}
        youtubeUrl={socials.youtubeUrl}
        savedCount={savedIds.length}
        onWatchDemo={() => setShowVideoModal(true)}
      />

      <main>
        <HeroSection
          subscribersCount={stats.subscribersCount}
          totalViews={stats.totalViews}
          mentoredCount={stats.mentoredStudents}
          yearsExperience={stats.yearsExperience}
          showVideoModal={showVideoModal}
          setShowVideoModal={setShowVideoModal}
        />

        <ScrollingBanners />

        {loading ? (
          <div className="mx-auto max-w-7xl px-4 py-14 text-center text-sm text-slate-500 dark:text-slate-400">
            Loading counseling plans & courses...
          </div>
        ) : (
          <>
            <CourseCatalog
              courses={courses}
              savedIds={savedIds}
              onToggleSave={toggleSave}
              onEnroll={(course) => setSelectedCourse(course)}
              showControls={true}
              showViewAllLink={true}
              maxItems={9}
            />

            <BundleBuilder
              courses={courses}
              onEnroll={(course) => setSelectedCourse(course)}
            />
          </>
        )}

        {/* Streamlined 3-Card Hub: Rank Predictor, Timelines & Android App */}
        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid gap-4 md:grid-cols-3">
            <Link
              href="/simulator"
              className="group flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md dark:border-white/10 dark:bg-[#0B1221]"
            >
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600 dark:bg-cyan-500/15 dark:text-cyan-300">
                  <Calculator className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-cyan-400">
                    9 Counseling Boards
                  </span>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Rank & Seat Predictor
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    JoSAA, CSAB, AKTU, MPDTE, WBJEE & more.
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-600 dark:group-hover:text-cyan-400" />
            </Link>

            <Link
              href="/counselings"
              className="group flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md dark:border-white/10 dark:bg-[#0B1221]"
            >
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <Compass className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    Schedules & Rules
                  </span>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Counseling Guides
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    Compare round timelines & eligibility.
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-emerald-600 dark:group-hover:text-emerald-400" />
            </Link>

            <Link
              href="/download"
              className="group flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md dark:border-white/10 dark:bg-[#0B1221]"
            >
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    Android App v1.0.11
                  </span>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Download Mobile App
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    Pocket predictor, AI mentor & plans.
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400" />
            </Link>
          </div>
        </section>

        <ReviewsSection />

        <TrustAndFaq />

        <LeadSection
          supportWhatsapp={settings.support_whatsapp}
          supportEmail={settings.support_email}
          youtubeUrl={socials.youtubeUrl}
          instagramUrl={socials.instagramUrl}
          facebookUrl={socials.facebookUrl}
          linkedinUrl={socials.linkedinUrl}
        />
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

      {selectedCourse && (
        <CheckoutModal
          course={selectedCourse}
          onClose={() => setSelectedCourse(null)}
        />
      )}
    </div>
  );
}
