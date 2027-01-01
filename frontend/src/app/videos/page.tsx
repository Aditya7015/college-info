'use client';

import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { SocialVideoShowcase } from '@/components/SocialVideoShowcase';
import { useStoreData } from '@/lib/useStoreData';
import { ArrowRight, Award, TrendingUp, Tv, Users } from 'lucide-react';
import Link from 'next/link';

export default function VideosPage() {
  const { settings, socialFeed, savedIds, stats, socials, loading } = useStoreData();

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
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-red-600 dark:text-red-400">
                <Tv className="h-4 w-4" />
                YouTube, Instagram Reels & LinkedIn Hub
              </span>
              <h1 className="font-display mt-2 text-3xl font-extrabold text-slate-900 dark:text-white sm:text-4xl">
                {stats.totalViews} Views • {stats.mentoredStudents} Mentored
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
                Watch honest college reviews, JEE cutoff breakdowns, and counseling round
                alerts directly from our official channels.
              </p>
            </div>

            <Link
              href="/courses"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-3 text-xs font-bold text-white shadow-lg shadow-blue-600/20"
            >
              Get 1-on-1 Counseling
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.03]">
              <Award className="h-4 w-4 text-amber-500" />
              <p className="mt-1.5 text-xl font-extrabold text-slate-900 dark:text-white">
                {stats.mentoredStudents}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Students Sent to Dream Colleges
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.03]">
              <TrendingUp className="h-4 w-4 text-emerald-500" />
              <p className="mt-1.5 text-xl font-extrabold text-slate-900 dark:text-white">
                {stats.totalViews}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Views Across YouTube & Socials
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.03]">
              <Users className="h-4 w-4 text-red-500" />
              <p className="mt-1.5 text-xl font-extrabold text-slate-900 dark:text-white">
                {stats.subscribersCount}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                YouTube Subscribers
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.03]">
              <Tv className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
              <p className="mt-1.5 text-xl font-extrabold text-slate-900 dark:text-white">
                {stats.yearsExperience}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Mentoring Experience
              </p>
            </div>
          </div>
        </div>
      </section>

      <main>
        <SocialVideoShowcase
          feed={socialFeed}
          loading={loading}
          youtubeUrl={socials.youtubeUrl}
          instagramUrl={socials.instagramUrl}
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
