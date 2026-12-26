'use client';

import { BundleBuilder } from '@/components/BundleBuilder';
import { CheckoutModal } from '@/components/CheckoutModal';
import { CounselingExplorer } from '@/components/CounselingExplorer';
import { CourseCatalog } from '@/components/CourseCatalog';
import { Footer } from '@/components/Footer';
import { HeroSection } from '@/components/HeroSection';
import { LeadSection } from '@/components/LeadSection';
import { MobileAppBanner } from '@/components/MobileAppBanner';
import { Navbar } from '@/components/Navbar';
import { ReviewsSection } from '@/components/ReviewsSection';
import { ScrollingBanners } from '@/components/ScrollingBanners';
import { SocialVideoShowcase } from '@/components/SocialVideoShowcase';
import { TrustAndFaq } from '@/components/TrustAndFaq';
import { Course } from '@/lib/api';
import { useStoreData } from '@/lib/useStoreData';
import { ArrowRight, ArrowUp, Calculator, Compass, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

export default function HomePage() {
  const {
    platforms,
    courses,
    settings,
    socialFeed,
    savedIds,
    toggleSave,
    loading,
    stats,
    socials,
  } = useStoreData();
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [showVideoModal, setShowVideoModal] = useState(false);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F8F9FC] text-slate-900 transition-colors duration-300 dark:bg-[#060B18] dark:text-slate-100">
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

        {/* Target Campuses & Live Counseling Highlights Directly Below Hero */}
        <ScrollingBanners />

        {/* 9 Counseling Plans Directly Below Highlights + View All Redirect */}
        {loading ? (
          <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-slate-500 dark:text-slate-400">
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

        {!loading && (
          <CounselingExplorer
            platforms={platforms}
            onSelectCourse={(course) => setSelectedCourse(course)}
          />
        )}

        {/* Lightweight Dedicated Route Highlights (Simulator & Boards) */}
        <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="grid gap-4 md:grid-cols-2">
            <Link
              href="/simulator"
              className="group flex items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-lg dark:border-white/10 dark:bg-[#0B1221]"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600/10 text-blue-600 dark:bg-cyan-500/15 dark:text-cyan-300">
                  <Calculator className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-cyan-400">
                    Free Tool
                  </span>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Try JEE Main Rank & Seat Simulator
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    Check likely NITs, IIITs, DTU & AKTU options at your rank before enrolling.
                  </p>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-600 dark:group-hover:text-cyan-400" />
            </Link>

            <Link
              href="/counselings"
              className="group flex items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-lg dark:border-white/10 dark:bg-[#0B1221]"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <Compass className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    8 National & State Boards
                  </span>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Compare JoSAA, CSAB, AKTU, IPU & State Timelines
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    See full round schedules, eligibility, and board-specific counseling plans.
                  </p>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-emerald-600 dark:group-hover:text-emerald-400" />
            </Link>
          </div>
        </section>

        <SocialVideoShowcase
          feed={socialFeed}
          youtubeUrl={socials.youtubeUrl}
          instagramUrl={socials.instagramUrl}
          linkedinUrl={socials.linkedinUrl}
        />

        <ReviewsSection />

        <TrustAndFaq />

        <MobileAppBanner />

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

      {/* Floating Quick-Action Dock (Desktop/Tablet only so mobile stays uncluttered) */}
      <div className="fixed bottom-5 left-5 z-30 hidden items-center gap-2 sm:flex">
        <a
          href="#courses"
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/25 transition hover:-translate-y-0.5"
        >
          View Counseling Plans
        </a>
        <a
          href="#consultation"
          className="hidden items-center gap-2 rounded-full border border-blue-200 bg-white/95 px-4 py-2.5 text-xs font-bold text-slate-900 shadow-lg backdrop-blur transition hover:-translate-y-0.5 dark:border-cyan-400/30 dark:bg-[#0B1221]/95 dark:text-white sm:inline-flex"
        >
          <MessageCircle className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          Free Help
        </a>
        <a
          href="#"
          aria-label="Scroll to top"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-700 shadow-lg transition hover:-translate-y-0.5 dark:border-white/15 dark:bg-[#0B1221]/95 dark:text-slate-200"
        >
          <ArrowUp className="h-4 w-4" />
        </a>
      </div>

      {selectedCourse && (
        <CheckoutModal
          course={selectedCourse}
          onClose={() => setSelectedCourse(null)}
        />
      )}
    </div>
  );
}
