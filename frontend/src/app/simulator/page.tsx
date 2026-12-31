'use client';

import { CheckoutModal } from '@/components/CheckoutModal';
import { CourseCatalog } from '@/components/CourseCatalog';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { RankSimulator } from '@/components/RankSimulator';
import { Course } from '@/lib/api';
import { useStoreData } from '@/lib/useStoreData';
import { Calculator } from 'lucide-react';
import { useState } from 'react';

export default function SimulatorPage() {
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

  return (
    <div className="min-h-screen bg-[#F8F9FC] text-slate-900 dark:bg-[#060B18] dark:text-slate-100">
      <Navbar
        subscribersCount={stats.subscribersCount}
        totalViews={stats.totalViews}
        mentoredCount={stats.mentoredStudents}
        youtubeUrl={socials.youtubeUrl}
        savedCount={savedIds.length}
      />

      <section className="border-b border-slate-200/80 bg-white py-10 dark:border-white/10 dark:bg-[#070D1C]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-blue-600 dark:text-cyan-400">
            <Calculator className="h-4 w-4" />
            Free College Predictor & Rank Strategy
          </span>
          <h1 className="font-display mt-2 text-3xl font-extrabold text-slate-900 dark:text-white sm:text-4xl">
            Predict Colleges Across 9 Counseling Boards
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            Enter your rank, category, and home state to check real opening and closing cutoffs across JoSAA, CSAB, AKTU, MPDTE, JAC Delhi, JAC Chandigarh, IPU, WBJEE, and Rajasthan REAP.
          </p>
        </div>
      </section>

      <main>
        <RankSimulator />

        {/* SEO Guide & FAQ Section for Organic Search */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#0B1221] sm:p-10">
            <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
              How the College Info Rank &amp; Seat Predictor Works
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Our JEE Main &amp; State Engineering College Predictor compares your CRL or
              category rank against verified opening and closing cutoffs across 9 major
              counseling boards: JoSAA (IITs, NITs, IIITs, GFTIs), CSAB Special Rounds,
              JAC Delhi (DTU, NSUT, IIIT-D, IGDTUW), IPU (GGSIPU), AKTU (UPTAC), JAC
              Chandigarh, MPDTE, WBJEE, and Rajasthan REAP.
            </p>

            <div className="mt-8 grid gap-6 md:grid-cols-3">
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 dark:border-white/10 dark:bg-white/[0.03]">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  1. Safe, Moderate &amp; Dream Tiers
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Colleges are grouped by admission probability so you can lock safe backups
                  while still targeting ambitious branches in later float/slide rounds.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 dark:border-white/10 dark:bg-white/[0.03]">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  2. Home State vs. Other State Quotas
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  State boards like AKTU, JAC Delhi, and MPDTE reserve up to 85% of seats for
                  home-state candidates, dramatically improving your cutoff range.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 dark:border-white/10 dark:bg-white/[0.03]">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  3. Custom Choice-Filling Order PDF
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Need a ready-to-upload priority list? Enroll in any counseling plan below for
                  a mentor-verified preference order PDF and round-by-round WhatsApp support.
                </p>
              </div>
            </div>
          </div>
        </section>

        {!loading && (
          <CourseCatalog
            courses={courses}
            savedIds={savedIds}
            onToggleSave={toggleSave}
            onEnroll={(course) => setSelectedCourse(course)}
            showViewAllLink={true}
          />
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

      {selectedCourse && (
        <CheckoutModal
          course={selectedCourse}
          onClose={() => setSelectedCourse(null)}
        />
      )}
    </div>
  );
}
