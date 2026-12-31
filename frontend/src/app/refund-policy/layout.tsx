import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Refund Policy',
  description:
    'Refund and cancellation policy for College Info counseling plans and mentorship packages.',
  path: '/refund-policy',
});

export default function RefundPolicyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
