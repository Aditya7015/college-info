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
