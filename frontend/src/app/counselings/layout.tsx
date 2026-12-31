import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Engineering Counseling Directory — JoSAA, CSAB, AKTU & State Boards',
  description:
    'Complete directory of engineering counseling rounds, eligibility rules, and dates for JoSAA, CSAB, JAC Delhi, IPU, AKTU, MPDTE, and HSTES.',
  path: '/counselings',
  keywords: [
    'engineering counseling boards India',
    'JoSAA CSAB dates',
    'state engineering counseling',
    'UPTAC AKTU counseling',
  ],
});

export default function CounselingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
