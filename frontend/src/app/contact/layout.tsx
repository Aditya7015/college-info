import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Contact College Info Support & Mentorship Desk',
  description:
    'Reach the College Info engineering admission support team on WhatsApp or email (support@collegeinfo.app) for counseling queries and enrollment assistance.',
  path: '/contact',
  keywords: ['contact College Info', 'College Info support'],
});

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
