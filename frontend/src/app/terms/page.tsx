'use client';

import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { useStoreData } from '@/lib/useStoreData';

export default function TermsPage() {
  const { settings, savedIds, stats, socials, loading } = useStoreData();

  return (
    <div className="min-h-screen bg-[#F8F9FC] text-slate-900 dark:bg-[#060B18] dark:text-slate-100">
      <Navbar
        subscribersCount={stats.subscribersCount}
        totalViews={stats.totalViews}
        mentoredCount={stats.mentoredStudents}
        youtubeUrl={socials.youtubeUrl}
        savedCount={savedIds.length}
      />

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-white/10 dark:bg-[#0B1221]">
          <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
            Terms & Conditions
          </h1>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Effective Date: December 25, 2026 • College Info Counseling
          </p>

          <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            <section>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                1. Scope of Counseling Services
              </h2>
              <p className="mt-1">
                College Info provides digital engineering admission counseling plans,
                rank-based preference order lists, choice-filling mentorship, and online
                strategy support for JoSAA, CSAB, AKTU, JAC Delhi, JAC Chandigarh, IPU,
                MPDTE, and HSTES rounds.
              </p>
            </section>

            <section>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                2. Advisory Disclaimer
              </h2>
              <p className="mt-1">
                All seat predictions, cutoff analyses, and preference sheets are prepared
                using historical counseling trends and student-provided rank/category
                details. Final seat allotment is solely governed by official counseling
                authorities (JoSAA, CSAB, respective state boards).
              </p>
            </section>

            <section>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                3. Account & Content Usage
              </h2>
              <p className="mt-1">
                Personalized preference sheets and mentorship guides are for the enrolled
                student’s personal use only and may not be resold or redistributed.
              </p>
            </section>

            <section>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                4. Support Contact
              </h2>
              <p className="mt-1">
                For questions regarding these terms, contact{' '}
                {loading ? (
                  <span className="inline-block h-3.5 w-40 animate-pulse rounded bg-slate-200 align-middle dark:bg-white/10" />
                ) : (
                  <>
                    <strong>{settings.support_email ?? 'support@collegeinfo.app'}</strong> or
                    WhatsApp <strong>{settings.support_whatsapp ?? '+91 94163 41454'}</strong>
                  </>
                )}
                .
              </p>
            </section>
          </div>
        </div>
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
    </div>
  );
}
