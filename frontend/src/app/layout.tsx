import { AiChatbotWidget } from '@/components/AiChatbotWidget';
import { ScrollToTop } from '@/components/ScrollToTop';
import { StudentAuthModal } from '@/components/StudentAuthModal';
import { ThemeProvider } from '@/components/ThemeProvider';
import { StudentAuthProvider } from '@/lib/studentAuth';
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from '@/lib/seo';
import type { Metadata } from 'next';
import { Outfit, Plus_Jakarta_Sans } from 'next/font/google';
import Script from 'next/script';
import { Suspense } from 'react';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
});

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
});

const GA_MEASUREMENT_ID =
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || 'G-R2002X67PK';
const GOOGLE_SITE_VERIFICATION = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'College Info | JoSAA, CSAB, AKTU & State Engineering Counseling',
    template: '%s | College Info',
  },
  description:
    'Trusted by 14,000+ engineering aspirants. Personalized choice filling, JEE rank college predictor, and 1-on-1 mentorship for JoSAA, CSAB, AKTU, JAC Delhi, IPU, MPDTE & HSTES.',
  keywords: [
    'JoSAA counseling 2026',
    'CSAB special round',
    'JEE Main college predictor',
    'AKTU choice filling',
    'JAC Delhi counseling',
    'IPU GGSIPU counseling',
    'MPDTE counseling',
    'HSTES Haryana counseling',
    'engineering counseling mentorship',
    'College Info',
  ],
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: 'College Info | JoSAA, CSAB, AKTU & State Engineering Counseling',
    description:
      'Personalized choice filling order PDFs, JEE rank college predictor, and 1-on-1 WhatsApp mentorship across 9 engineering counseling boards.',
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: 'College Info Engineering Counseling Platform',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'College Info | JoSAA, CSAB, AKTU & State Engineering Counseling',
    description:
      'Personalized choice filling, JEE rank predictor, and 1-on-1 mentorship for JoSAA, CSAB, AKTU, JAC Delhi, IPU, MPDTE & HSTES.',
    images: [DEFAULT_OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  ...(GOOGLE_SITE_VERIFICATION
    ? { verification: { google: GOOGLE_SITE_VERIFICATION } }
    : {}),
};

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'EducationalOrganization',
      '@id': `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}${DEFAULT_OG_IMAGE}`,
      email: 'support@collegeinfo.app',
      description:
        'Engineering admission counseling platform offering personalized choice-filling lists, rank predictors, and 1-on-1 mentorship for JoSAA, CSAB, AKTU, JAC Delhi, IPU, MPDTE, and HSTES.',
      sameAs: [
        'https://www.youtube.com/@CollegeInfo',
        'https://www.instagram.com/collegeinfo',
      ],
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      publisher: { '@id': `${SITE_URL}/#organization` },
      inLanguage: 'en-IN',
    },
    {
      '@type': 'FAQPage',
      '@id': `${SITE_URL}/#faq`,
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Which engineering counselings does College Info cover?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'College Info covers JoSAA, CSAB Special Rounds, JAC Delhi, IPU (GGSIPU), AKTU (UPTAC), JAC Chandigarh, MPDTE, HSTES Haryana, WBJEE, and Rajasthan REAP.',
          },
        },
        {
          '@type': 'Question',
          name: 'What is included in a College Info counseling plan?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Every plan includes a custom rank-verified choice-filling preference order PDF, document verification guidance, and round-by-round WhatsApp mentor support.',
          },
        },
        {
          '@type': 'Question',
          name: 'Is the JEE Rank & College Predictor free to use?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes, the Rank & Seat Predictor at collegeinfo.app/simulator is completely free to use across 9 counseling boards.',
          },
        },
      ],
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${outfit.variable} scroll-smooth`}
      suppressHydrationWarning
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('ci_theme')==='dark'){document.documentElement.classList.add('dark')}else{document.documentElement.classList.remove('dark')}}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-screen bg-[#F8FAFC] text-slate-900 transition-colors duration-300 dark:bg-[#060B18] dark:text-slate-100 font-sans antialiased selection:bg-blue-500/20 selection:text-blue-700 dark:selection:text-blue-200">
        {GA_MEASUREMENT_ID ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_MEASUREMENT_ID}');`}
            </Script>
          </>
        ) : null}
        <ThemeProvider>
          <StudentAuthProvider>
            <Suspense fallback={null}>
              <ScrollToTop />
            </Suspense>
            {children}
            <StudentAuthModal />
            <Suspense fallback={null}>
              <AiChatbotWidget />
            </Suspense>
          </StudentAuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
