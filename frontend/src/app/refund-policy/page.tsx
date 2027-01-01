'use client';

import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { useStoreData } from '@/lib/useStoreData';

export default function RefundPolicyPage() {
  const { settings, savedIds, stats, socials } = useStoreData();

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
            Refund & Cancellation Policy
          </h1>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Effective Date: December 25, 2026 • College Info Counseling
          </p>

          <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            <section>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                1. Cancellation & Eligibility Before Delivery
              </h2>
              <p className="mt-1">
                If you accidentally enrolled in the wrong counseling plan or wish to
                cancel before your customized choice-filling PDF and 1-on-1 mentor
                session have been delivered, you may request a cancellation within{' '}
                <strong>24 hours</strong> of payment.
              </p>
            </section>

            <section>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                2. Non-Refundable Digital Deliverables
              </h2>
              <p className="mt-1">
                Once the personalized choice-filling preference sheet has been generated
                and shared or mentorship sessions have commenced, fees are non-refundable
                as mentor time and custom rank data preparation have been fulfilled.
              </p>
            </section>

            <section>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                3. Duplicate Payments & Processing Timeline
              </h2>
              <p className="mt-1">
                In case of duplicate charges or failed checkout settlement, approved
                refunds are processed back to the original payment source within{' '}
                <strong>5–7 business days</strong>. Write to{' '}
                <strong>{settings.support_email ?? 'support@collegeinfo.app'}</strong> with
                your Payment ID.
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
