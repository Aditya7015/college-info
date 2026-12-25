'use client';

import { BundleBuilder } from '@/components/BundleBuilder';
import { CheckoutModal } from '@/components/CheckoutModal';
import { CourseCatalog } from '@/components/CourseCatalog';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { TrustAndFaq } from '@/components/TrustAndFaq';
import { Course } from '@/lib/api';
import { useStoreData } from '@/lib/useStoreData';
import { Award, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import { useState } from 'react';

export default function CoursesPage() {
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

      {/* Focused Storefront Header */}
      <section className="border-b border-slate-200/80 bg-white py-10 dark:border-white/10 dark:bg-[#070D1C]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                Zero-Fee UPI Storefront • Launch Pricing Live
              </span>
              <h1 className="font-display mt-3 text-3xl font-extrabold text-slate-900 dark:text-white sm:text-4xl">
                All Engineering Counseling Courses & Combos
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
                Compare plans across JoSAA, CSAB, JAC Delhi, IPU, AKTU, MPDTE & HSTES.
                Join <strong>{stats.mentoredStudents}</strong> mentored students guided to
                their dream colleges.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-center dark:border-white/10 dark:bg-white/[0.03]">
                <Award className="mx-auto h-4 w-4 text-amber-500" />
                <p className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                  {stats.mentoredStudents}
                </p>
                <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  Mentored
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-center dark:border-white/10 dark:bg-white/[0.03]">
                <TrendingUp className="mx-auto h-4 w-4 text-emerald-500" />
                <p className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                  {stats.totalViews}
                </p>
                <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  Platform Views
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-center dark:border-white/10 dark:bg-white/[0.03]">
                <ShieldCheck className="mx-auto h-4 w-4 text-blue-600 dark:text-cyan-400" />
                <p className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                  0% Fee
                </p>
                <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  Direct UPI
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main>
        {loading ? (
          <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-slate-500">
            Loading counseling plans...
          </div>
        ) : (
          <>
            <CourseCatalog
              courses={courses}
              savedIds={savedIds}
              onToggleSave={toggleSave}
              onEnroll={(course) => setSelectedCourse(course)}
              showControls={true}
              showViewAllLink={false}
            />

            <BundleBuilder
              courses={courses}
              onEnroll={(course) => setSelectedCourse(course)}
            />
          </>
        )}

        <TrustAndFaq />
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
