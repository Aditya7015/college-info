'use client';

import { CheckoutModal } from '@/components/CheckoutModal';
import { CounselingExplorer } from '@/components/CounselingExplorer';
import { Footer } from '@/components/Footer';
import { LeadSection } from '@/components/LeadSection';
import { Navbar } from '@/components/Navbar';
import { Course } from '@/lib/api';
import { useStoreData } from '@/lib/useStoreData';
import { ArrowRight, Compass } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

export default function CounselingsPage() {
  const {
    platforms,
    settings,
    savedIds,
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
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-blue-600 dark:text-cyan-400">
              <Compass className="h-4 w-4" />
              Complete Engineering Counseling Directory
            </span>
            <h1 className="font-display mt-2 text-3xl font-extrabold text-slate-900 dark:text-white sm:text-4xl">
              JoSAA, CSAB, AKTU, JAC Delhi, IPU, MPDTE & HSTES
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
              Explore round schedules, eligibility rules, and dedicated choice-filling plans
              backed by {stats.yearsExperience} experience and {stats.mentoredStudents}{' '}
              mentored students.
            </p>
          </div>

          <Link
            href="/courses"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-3 text-xs font-bold text-white shadow-lg shadow-blue-600/20"
          >
            Compare All Plans
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <main>
        {loading ? (
          <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-slate-500">
            Loading counseling boards...
          </div>
        ) : (
          <CounselingExplorer
            platforms={platforms}
            onSelectCourse={(course) => setSelectedCourse(course)}
          />
        )}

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
