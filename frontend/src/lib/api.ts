export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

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

export interface LeadEnrolledCourse {
  courseTitle: string;
  paymentStatus: string;
  amountPaidInr: number;
  createdAt: string;
  count?: number;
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
  hasAccount?: boolean;
  enrolledStatus?: 'VERIFIED' | 'PENDING' | 'NOT_ENROLLED';
  totalPaidInr?: number;
  enrolledCourses?: LeadEnrolledCourse[];
}

export interface RegisteredStudent {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  examRank: string | null;
  targetCounseling: string | null;
  homeState: string | null;
  createdAt: string;
  leadId: string | null;
  leadStatus: string;
  enrolledStatus: 'VERIFIED' | 'PENDING' | 'NOT_ENROLLED';
  totalPaidInr: number;
  enrolledCourses: LeadEnrolledCourse[];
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

export async function apiFetch<T>(
  path: string,
  options?: RequestInit & { token?: string },
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options?.headers as Record<string, string> | undefined),
  };
  if (options?.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    cache: 'no-store',
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      message = Array.isArray(err.message)
        ? err.message.join(', ')
        : err.message || message;
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }
  return res.json();
}
