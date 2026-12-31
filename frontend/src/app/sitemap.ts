import type { MetadataRoute } from 'next';

const BASE_URL = 'https://collegeinfo.app';

const FALLBACK_COURSE_SLUGS = [
  'josaa-csab-super-combo',
  'josaa-complete-counseling',
  'csab-special-rounds-pack',
  'jac-delhi-premium',
  'ipu-ggsipu-choice-filling',
  'aktu-uptac-choice-filling-pro',
  'jac-chandigarh-counseling',
  'mpdte-engineering-counseling',
  'hstes-haryana-counseling',
];

async function getCourseSlugs(): Promise<string[]> {
  const apiBase =
    process.env.NEXT_PUBLIC_API_URL || 'https://api.collegeinfo.app/api';
  try {
    const res = await fetch(`${apiBase}/courses`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return FALLBACK_COURSE_SLUGS;
    const data = await res.json();
    if (Array.isArray(data) && data.length > 0) {
      const slugs = data
        .map((c: { slug?: string }) => c?.slug)
        .filter((s): s is string => typeof s === 'string' && s.length > 0);
      if (slugs.length > 0) return slugs;
    }
  } catch {
    // Fallback to static slugs if API is unreachable during build
  }
  return FALLBACK_COURSE_SLUGS;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
    priority: number;
  }> = [
    { path: '', changeFrequency: 'daily', priority: 1.0 },
    { path: '/simulator', changeFrequency: 'weekly', priority: 0.95 },
    { path: '/courses', changeFrequency: 'daily', priority: 0.95 },
    { path: '/counselings', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/download', changeFrequency: 'monthly', priority: 0.85 },
    { path: '/videos', changeFrequency: 'weekly', priority: 0.8 },
    { path: '/contact', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/privacy', changeFrequency: 'yearly', priority: 0.3 },
    { path: '/terms', changeFrequency: 'yearly', priority: 0.3 },
    { path: '/refund-policy', changeFrequency: 'yearly', priority: 0.3 },
  ];

  const courseSlugs = await getCourseSlugs();

  const staticEntries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${BASE_URL}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  const courseEntries: MetadataRoute.Sitemap = courseSlugs.map((slug) => ({
    url: `${BASE_URL}/courses/${slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  return [...staticEntries, ...courseEntries];
}
