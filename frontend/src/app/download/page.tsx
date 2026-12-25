'use client';

import { Footer } from '@/components/Footer';
import { MobileAppBanner } from '@/components/MobileAppBanner';
import { Navbar } from '@/components/Navbar';
import { useStoreData } from '@/lib/useStoreData';

export default function DownloadAppPage() {
  const { settings, savedIds, stats, socials } = useStoreData();

  return (
    <div className="min-h-screen bg-[#F8F9FC] text-slate-900 transition-colors duration-300 dark:bg-[#060B18] dark:text-slate-100">
      <Navbar
        subscribersCount={stats.subscribersCount}
        totalViews={stats.totalViews}
        mentoredCount={stats.mentoredStudents}
        youtubeUrl={socials.youtubeUrl}
        savedCount={savedIds.length}
      />

      <main className="py-6">
        <MobileAppBanner />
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
