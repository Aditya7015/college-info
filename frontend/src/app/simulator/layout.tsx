import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'JEE Rank & College Predictor 2026 — 9 Counseling Boards',
  description:
    'Free engineering college predictor for JoSAA, CSAB, AKTU, MPDTE, JAC Delhi, JAC Chandigarh, IPU, WBJEE, and Rajasthan REAP. Check real opening and closing rank cutoffs.',
  path: '/simulator',
  keywords: [
    'JEE Main college predictor',
    'JoSAA rank predictor',
    'CSAB cutoff predictor',
    'AKTU college predictor',
    'engineering rank simulator',
  ],
});

export default function SimulatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
