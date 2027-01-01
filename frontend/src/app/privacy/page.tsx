'use client';

import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { useStoreData } from '@/lib/useStoreData';

export default function PrivacyPage() {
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
                2. Payment Processing (Razorpay &amp; Direct UPI QR)
              </h2>
              <p className="mt-1">
                Depending on the selected checkout option, payments are processed either
                via <strong>Razorpay’s encrypted payment gateway</strong> (cards,
                netbanking, wallets, and UPI Instant Checkout) or via{' '}
                <strong>Direct UPI QR</strong> (where you submit your 12-digit UPI UTR /
                reference number for enrollment verification). College Info does not store
                your debit/credit card numbers, CVVs, UPI PINs, or banking passwords on
                its servers.
              </p>
            </section>

            <section>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                3. Service Providers &amp; Processor Categories
              </h2>
              <p className="mt-1">
                We rely on vetted third-party service providers solely to operate the
                platform: (a) <strong>Payment &amp; Banking Partners</strong> (Razorpay
                and UPI payment rails for transaction settlement), (b) <strong>Cloud
                Hosting &amp; Database Infrastructure</strong> (Microsoft Azure, Vercel,
                and managed PostgreSQL/Redis providers for web, API, and session state),
                and (c) <strong>Messaging &amp; AI Support Providers</strong> (WhatsApp
                delivery infrastructure and AI inference providers for counseling chat and
                voice assistance).
              </p>
            </section>

            <section>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                4. Data Retention &amp; Deletion
              </h2>
              <p className="mt-1">
                Callback and inquiry leads are retained for up to{' '}
                <strong>12 months</strong> (one counseling cycle) or until you request
                deletion. Enrollment, payment, and receipt records are retained for up to{' '}
                <strong>7 years</strong> as required for accounting, tax, and audit
                compliance. Voice and chat prompts are processed transiently to answer
                your counseling questions and are never sold to third-party advertisers.
                To request data access or deletion, email{' '}
                {loading ? (
                  <span className="inline-block h-3.5 w-36 animate-pulse rounded bg-slate-200 align-middle dark:bg-white/10" />
                ) : (
                  <strong>{settings.support_email ?? 'support@collegeinfo.app'}</strong>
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
