import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'All Engineering Counseling Plans & Combos',
  description:
    'Compare JoSAA, CSAB, JAC Delhi, IPU, AKTU, MPDTE & HSTES counseling plans with personalized choice-filling PDFs and 1-on-1 WhatsApp mentorship.',
  path: '/courses',
  keywords: [
    'JoSAA counseling plan',
    'CSAB counseling mentorship',
    'AKTU choice filling PDF',
    'JAC Delhi counseling package',
  ],
});

export default function CoursesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
