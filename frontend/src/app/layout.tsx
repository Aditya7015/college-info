import { AiChatbotWidget } from '@/components/AiChatbotWidget';
import { ThemeProvider } from '@/components/ThemeProvider';
import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Space_Grotesk } from 'next/font/google';
import { Suspense } from 'react';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space',
});

export const metadata: Metadata = {
  title: 'College Info | JoSAA, CSAB, AKTU & State Engineering Counseling',
  description:
    'Trusted by 15,400+ engineering aspirants. Personalized choice filling, rank analysis, and 1-on-1 mentorship for JoSAA, CSAB, AKTU, JAC Delhi, IPU, MPDTE & HSTES.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${spaceGrotesk.variable} scroll-smooth`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('ci_theme')==='dark'){document.documentElement.classList.add('dark')}else{document.documentElement.classList.remove('dark')}}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-screen bg-[#F8F9FC] text-slate-900 transition-colors duration-300 dark:bg-[#060B18] dark:text-slate-100 font-sans antialiased selection:bg-blue-500/20 selection:text-blue-700 dark:selection:text-blue-200">
        <ThemeProvider>
          {children}
          <Suspense fallback={null}>
            <AiChatbotWidget />
          </Suspense>
        </ThemeProvider>
      </body>
    </html>
  );
}
