import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'College Info — Engineering Counseling & Rank Predictor',
    short_name: 'College Info',
    description:
      'Personalized JEE choice filling, rank analysis, and 1-on-1 mentorship for JoSAA, CSAB, AKTU, JAC Delhi, IPU, MPDTE & HSTES.',
    start_url: '/',
    display: 'standalone',
    background_color: '#060B18',
    theme_color: '#2563EB',
    icons: [
      {
        src: '/images/iit-bombay.jpg',
        sizes: '512x512',
        type: 'image/jpeg',
      },
    ],
  };
}
