import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import {
  apiFetch,
  CounselingPlatform,
  Course,
  SocialFeedResponse,
} from './api';

const SAVED_KEY = 'ci_saved_courses';

export function useStoreData() {
  const [platforms, setPlatforms] = useState<CounselingPlatform[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [socialFeed, setSocialFeed] = useState<SocialFeedResponse | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const [p, c, s, sf] = await Promise.all([
        apiFetch<CounselingPlatform[]>('/platforms'),
        apiFetch<Course[]>('/courses'),
        apiFetch<Record<string, string>>('/settings'),
        apiFetch<SocialFeedResponse>('/social/feed').catch(() => null),
      ]);
      setPlatforms(p);
      setCourses(c);
      setSettings(s);
      setSocialFeed(sf);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach College Info server');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(SAVED_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setSavedIds(parsed);
        }
      })
      .catch(() => {});

    loadData(false);
  }, [loadData]);

  const toggleSave = useCallback((id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      AsyncStorage.setItem(SAVED_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  return {
    platforms,
    courses,
    settings,
    socialFeed,
    savedIds,
    toggleSave,
    loading,
    refreshing,
    error,
    reload: () => loadData(true),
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
      whatsappNumber: settings.support_whatsapp ?? '+917015872386',
      supportEmail: settings.support_email ?? 'support@collegeinfo.in',
    },
  };
}
