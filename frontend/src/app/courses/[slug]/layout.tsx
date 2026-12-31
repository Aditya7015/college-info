import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from '@/lib/seo';
import type { Metadata } from 'next';

const SLUG_LABELS: Record<string, string> = {
  'josaa-csab-super-combo': 'JoSAA + CSAB Super Combo Counseling Plan',
  'josaa-complete-counseling': 'JoSAA Complete Counseling Mentorship',
  'csab-special-rounds-pack': 'CSAB Special Rounds Choice Filling Pack',
  'jac-delhi-premium': 'JAC Delhi Premium Counseling Plan',
  'ipu-ggsipu-choice-filling': 'IPU (GGSIPU) Choice Filling Mentorship',
  'aktu-uptac-choice-filling-pro': 'AKTU (UPTAC) Choice Filling Pro Plan',
  'jac-chandigarh-counseling': 'JAC Chandigarh Counseling Plan',
  'mpdte-engineering-counseling': 'MPDTE Engineering Counseling Plan',
  'hstes-haryana-counseling': 'HSTES Haryana Counseling Plan',
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const fallbackTitle =
    SLUG_LABELS[slug] ??
    slug
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

  let title = fallbackTitle;
  let description = `Get personalized rank-verified choice filling order PDF, document verification review, and 1-on-1 WhatsApp mentorship for ${fallbackTitle}.`;

  const apiBase =
    process.env.NEXT_PUBLIC_API_URL || 'https://api.collegeinfo.app/api';
  try {
    const res = await fetch(`${apiBase}/courses/${slug}`, {
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const course = await res.json();
      if (course?.title) title = course.title;
      if (course?.description) description = course.description;
    }
  } catch {
    // Use fallback metadata if API is unavailable at build/request time
  }

  const canonicalUrl = `${SITE_URL}/courses/${slug}`;

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      url: canonicalUrl,
      siteName: SITE_NAME,
      title,
      description,
      images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [DEFAULT_OG_IMAGE],
    },
  };
}

export default function CourseSlugLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
