export const API_URL = 'https://college-info-api-l38v.onrender.com/api';
export const WEB_URL = 'https://collegeinfo.dpdns.org';

export interface CounselingPlatform {
  id: string;
  slug: string;
  name: string;
  shortTag: string;
  badgeText: string;
  description: string;
  eligibility: string;
  timelineJson: string;
  accentColor: string;
  isActive: boolean;
  sortOrder: number;
  courses?: Course[];
  _count?: { courses: number };
}

export interface Course {
  id: string;
  platformId: string | null;
  platform?: CounselingPlatform | null;
  slug: string;
  title: string;
  subtitle: string;
  priceInr: number;
  originalPriceInr: number;
  badge: string | null;
  featuresJson: string;
  thumbnailStyle: string;
  previewVideoUrl: string | null;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
  _count?: { enrollments: number };
}

export interface Enrollment {
  id: string;
  studentName: string;
  email: string;
  phone: string;
  examRank: string | null;
  category: string;
  courseId: string;
  course?: Course;
  amountPaidInr: number;
  utrNumber: string | null;
  paymentStatus: string;
  notes: string | null;
  createdAt: string;
}

export interface Lead {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  examRank: string | null;
  targetCounseling: string;
  message: string | null;
  status: string;
  createdAt: string;
}

export interface YouTubeVideoItem {
  videoId: string;
  title: string;
  publishedAt: string;
  views: number;
  thumbnailUrl: string;
  url: string;
  isShort: boolean;
}

export interface SocialHighlight {
  id: string;
  platform: 'INSTAGRAM' | 'LINKEDIN' | 'YOUTUBE';
  title: string;
  subtitle: string | null;
  url: string;
  metricLabel: string | null;
  isActive: boolean;
}

export interface SocialFeedResponse {
  stats: {
    subscribers: string;
    totalViews: string;
    mentoredStudents?: string;
    videoCount: string;
    liveYoutubeSubscribers: string | null;
    liveYoutubeViews?: string | null;
    yearsExperience: string;
  };
  latestVideos: YouTubeVideoItem[];
  topViewedVideos: YouTubeVideoItem[];
  highlights: SocialHighlight[];
}

export interface SuggestedCourse {
  slug: string;
  title: string;
  priceInr: number;
  originalPriceInr: number;
  badge: string | null;
}

export interface CollegeMatchCard {
  id: string;
  counseling: string;
  institute: string;
  program: string;
  quota: string;
  round: number;
  closingRank: number;
  chance: 'Safe' | 'Moderate' | 'Ambitious';
}

export interface EnrollmentOrderResponse {
  enrollment: { id: string; paymentStatus: string };
  paymentMethod?: 'razorpay' | 'upi';
  razorpay?: {
    orderId: string;
    amount: number;
    currency: string;
    keyId: string;
    name: string;
    description: string;
    mode: string;
  } | null;
  upi: {
    vpa: string;
    merchantName: string;
    amount: number;
    upiUri: string;
    reference: string;
  };
}

export async function apiFetch<T>(
  path: string,
  options?: RequestInit & { token?: string; timeoutMs?: number },
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options?.timeoutMs ?? 25000);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options?.headers as Record<string, string> | undefined),
  };
  if (options?.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  try {
    const res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });

    if (!res.ok) {
      let message = `Request failed (${res.status})`;
      try {
        const err = await res.json();
        message = Array.isArray(err.message)
          ? err.message.join(', ')
          : err.message || message;
      } catch {
        // ignore JSON parse failure
      }
      throw new Error(message);
    }

    return res.json();
  } finally {
    clearTimeout(timeout);
  }
}

export function parseFeatures(featuresJson: string): string[] {
  try {
    const parsed = JSON.parse(featuresJson);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}
