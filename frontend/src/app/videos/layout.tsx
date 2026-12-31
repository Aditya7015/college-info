import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'College Reviews, JEE Cutoff Breakdowns & Counseling Videos',
  description:
    'Watch honest IIT, NIT, IIIT & state college reviews, JEE cutoff breakdowns, and counseling round strategy videos from College Info.',
  path: '/videos',
  keywords: [
    'College Info YouTube',
    'IIT NIT cutoff analysis',
    'JoSAA choice filling video',
  ],
});

export default function VideosLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
