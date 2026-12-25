'use client';

import {
  apiFetch,
  CounselingPlatform,
  Course,
  SocialFeedResponse,
} from '@/lib/api';
import { useEffect, useState } from 'react';

const SAVED_KEY = 'ci_saved_courses';

export function useStoreData() {
  const [platforms, setPlatforms] = useState<CounselingPlatform[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [socialFeed, setSocialFeed] = useState<SocialFeedResponse | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedIds(parsed);
      }
    } catch {
      // ignore storage errors
    }

    Promise.all([
      apiFetch<CounselingPlatform[]>('/platforms'),
      apiFetch<Course[]>('/courses'),
      apiFetch<Record<string, string>>('/settings'),
      apiFetch<SocialFeedResponse>('/social/feed').catch(() => null),
    ])
      .then(([p, c, s, sf]) => {
        setPlatforms(p);
        setCourses(c);
        setSettings(s);
        setSocialFeed(sf);
      })
      .catch((err) => {
        console.error('Failed to load platform data:', err);
      })
      .finally(() => setLoading(false));
  }, []);

  const toggleSave = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      try {
        localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  return {
    platforms,
    courses,
    settings,
    socialFeed,
    savedIds,
    toggleSave,
    loading,
    stats: {
      subscribersCount:
        socialFeed?.stats.subscribers ?? settings.subscribers_count ?? '15,400+',
      totalViews:
        socialFeed?.stats.totalViews ?? settings.total_views ?? '6 Lakh+',
      mentoredStudents:
        socialFeed?.stats.mentoredStudents ?? settings.mentored_count ?? '5,000+',
      yearsExperience:
        socialFeed?.stats.yearsExperience ?? settings.years_experience ?? '5+ Years',
    },
    socials: {
      youtubeUrl:
        settings.youtube_url ?? 'https://www.youtube.com/@collegeinfo77',
      instagramUrl:
        settings.instagram_url ?? 'https://www.instagram.com/collegeinfo7/',
      facebookUrl:
        settings.facebook_url ?? 'https://www.facebook.com/collegeinfo77/',
      linkedinUrl:
        settings.linkedin_url ?? 'https://www.linkedin.com/company/college-info7',
    },
  };
}
