import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Download College Info Android App (APK)',
  description:
    'Download the official College Info Android app for live rank prediction, AI voice counselor, choice-filling alerts, and instant WhatsApp mentor access.',
  path: '/download',
  keywords: [
    'College Info app download',
    'College Info APK',
    'JEE counseling Android app',
  ],
});

export default function DownloadLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
