'use client';

import { Footer } from '@/components/Footer';
import { LeadSection } from '@/components/LeadSection';
import { Navbar } from '@/components/Navbar';
import { useStoreData } from '@/lib/useStoreData';
import { Clock, Mail, MapPin, MessageSquare } from 'lucide-react';

export default function ContactPage() {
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

      <section className="border-b border-slate-200/80 bg-white py-10 dark:border-white/10 dark:bg-[#070D1C]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white sm:text-4xl">
            Contact College Info Counseling
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            Reach our engineering admission support team for enrollment help, payment
            queries, or counseling plan recommendations.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.03]">
              <MessageSquare className="h-4 w-4 text-emerald-500" />
              <p className="mt-2 text-xs font-bold text-slate-900 dark:text-white">
                WhatsApp Support
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                {loading ? (
                  <span className="inline-block h-3.5 w-28 animate-pulse rounded bg-slate-200 dark:bg-white/10" />
                ) : (
                  settings.support_whatsapp ?? '+91 94163 41454'
                )}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.03]">
              <Mail className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
              <p className="mt-2 text-xs font-bold text-slate-900 dark:text-white">
                Official Email
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                {loading ? (
                  <span className="inline-block h-3.5 w-36 animate-pulse rounded bg-slate-200 dark:bg-white/10" />
                ) : (
                  settings.support_email ?? 'support@collegeinfo.app'
                )}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.03]">
              <Clock className="h-4 w-4 text-amber-500" />
              <p className="mt-2 text-xs font-bold text-slate-900 dark:text-white">
                Support Hours & Entity
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-600 dark:text-slate-400">
                <MapPin className="h-3 w-3" /> India • Mon–Sun, 10 AM – 8 PM IST
              </p>
            </div>
          </div>
        </div>
      </section>

      <main>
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
    </div>
  );
}
