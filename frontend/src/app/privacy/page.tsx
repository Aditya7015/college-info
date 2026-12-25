'use client';

import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { useStoreData } from '@/lib/useStoreData';

export default function PrivacyPage() {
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
            Privacy Policy
          </h1>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Effective Date: December 25, 2026 • College Info Counseling
          </p>

          <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            <section>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                1. Information We Collect
              </h2>
              <p className="mt-1">
                When you enroll in a counseling plan or request a callback, we collect
                your name, email address, phone/WhatsApp number, JEE Main rank, category,
                and selected counseling boards strictly to prepare your personalized
                choice-filling strategy.
              </p>
            </section>

            <section>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                2. Payment Processing
              </h2>
              <p className="mt-1">
                Online payments are processed securely via Razorpay’s encrypted payment
                gateway. College Info does not store your debit/credit card numbers, UPI
                PINs, or banking passwords on its servers.
              </p>
            </section>

            <section>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                3. Data Confidentiality
              </h2>
              <p className="mt-1">
                Your contact information and JEE rank records are never sold or shared
                with unrelated third-party advertisers. To request data deletion, email{' '}
                <strong>{settings.support_email ?? 'support@collegeinfo.in'}</strong>.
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
