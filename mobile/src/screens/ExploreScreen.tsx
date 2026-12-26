import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  Image,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SpringPressable } from '../components/MotionComponents';
import {
  CounselingPlatform,
  Course,
  SocialFeedResponse,
} from '../lib/api';
import { useTheme } from '../lib/theme';

interface ExploreScreenProps {
  platforms: CounselingPlatform[];
  courses: Course[];
  socialFeed: SocialFeedResponse | null;
  refreshing: boolean;
  socials: {
    youtubeUrl: string;
    instagramUrl: string;
    facebookUrl: string;
    linkedinUrl: string;
  };
  onRefresh: () => void;
  onEnroll: (course: Course) => void;
}

export function ExploreScreen({
  platforms,
  courses,
  socialFeed,
  refreshing,
  socials,
  onRefresh,
  onEnroll,
}: ExploreScreenProps) {
  const { colors } = useTheme();
  const [selectedSlug, setSelectedSlug] = useState<string>(
    platforms[0]?.slug ?? 'josaa',
  );
  const [videoTab, setVideoTab] = useState<'latest' | 'top'>('latest');

  const activePlatform =
    platforms.find((p) => p.slug === selectedSlug) ?? platforms[0];

  let timeline: Array<{ phase: string; window: string }> = [];
  if (activePlatform?.timelineJson) {
    try {
      timeline = JSON.parse(activePlatform.timelineJson);
    } catch {
      timeline = [];
    }
  }

  const matchedCourse = activePlatform
    ? courses.find((c) => c.platformId === activePlatform.id) ?? courses[0]
    : undefined;

  const videos =
    videoTab === 'latest'
      ? socialFeed?.latestVideos ?? []
      : socialFeed?.topViewedVideos ?? [];

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.eyebrow, { color: colors.primary }]}>
            BOARDS & VIDEO HUB
          </Text>
          <Text style={[styles.heading, { color: colors.text }]}>
            Counselings & Channels
          </Text>
        </View>
        <View
          style={[
            styles.adminBtn,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Ionicons name="shield-checkmark" size={15} color={colors.accent} />
          <Text style={{ color: colors.text, fontSize: 12, fontWeight: '700' }}>
            2026 Live
          </Text>
        </View>
      </View>

      {/* Platform Switcher */}
      {platforms.length > 0 && (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabRow}
          >
            {platforms.map((p) => {
              const active = p.slug === activePlatform?.slug;
              return (
                <TouchableOpacity
                  key={p.id}
                  onPress={() => setSelectedSlug(p.slug)}
                  style={[
                    styles.tabPill,
                    {
                      backgroundColor: active ? colors.primary : colors.card,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 12.5,
                      fontWeight: '800',
                      color: active ? '#FFFFFF' : colors.textMuted,
                    }}
                  >
                    {p.shortTag}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {activePlatform && (
            <View
              style={[
                styles.boardCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <LinearGradient
                colors={['#1E3A8A', '#0891B2']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.boardHeroStrip}
              >
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{activePlatform.badgeText}</Text>
                </View>
                <Text style={styles.boardName}>{activePlatform.name}</Text>
              </LinearGradient>

              <View style={{ padding: 16 }}>
                <Text style={[styles.boardDesc, { color: colors.textMuted }]}>
                  {activePlatform.description}
                </Text>

                <View
                  style={[
                    styles.eligBox,
                    { backgroundColor: colors.cardAlt, borderColor: colors.border },
                  ]}
                >
                  <Text style={[styles.eligLabel, { color: colors.text }]}>
                    Eligibility Criteria
                  </Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12.5, marginTop: 3 }}>
                    {activePlatform.eligibility}
                  </Text>
                </View>

                {timeline.length > 0 && (
                  <View style={styles.timelineWrap}>
                    <Text style={[styles.eligLabel, { color: colors.text, marginBottom: 4 }]}>
                      Round Schedule
                    </Text>
                    {timeline.map((step, i) => (
                      <View key={i} style={styles.timelineRow}>
                        <View style={styles.timelineRail}>
                          <View style={[styles.dot, { backgroundColor: colors.primary }]} />
                          {i < timeline.length - 1 && (
                            <View style={[styles.line, { backgroundColor: colors.border }]} />
                          )}
                        </View>
                        <View style={[styles.timelineItem, { borderColor: colors.border, backgroundColor: colors.cardAlt }]}>
                          <Text style={{ color: colors.text, fontSize: 13, fontWeight: '700' }}>
                            {step.phase}
                          </Text>
                          <Text style={{ color: colors.primary, fontSize: 11.5, fontWeight: '700', marginTop: 2 }}>
                            {step.window}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}

                {matchedCourse && (
                  <TouchableOpacity
                    onPress={() => onEnroll(matchedCourse)}
                    activeOpacity={0.85}
                  >
                    <LinearGradient
                      colors={['#2563EB', '#0891B2']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.enrollCta}
                    >
                      <Text style={styles.enrollCtaText}>
                        Get {activePlatform.shortTag} Plan • ₹{matchedCourse.priceInr}
                      </Text>
                      <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
                    </LinearGradient>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}
        </>
      )}

      {/* YouTube Videos Feed */}
      <View style={styles.videoHeader}>
        <View>
          <Text style={[styles.eyebrow, { color: '#EF4444' }]}>
            YOUTUBE • {socialFeed?.stats.subscribers ?? '15,400+'} SUBSCRIBERS
          </Text>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            College Info Video Library
          </Text>
        </View>
      </View>

      <View style={styles.segmentWrap}>
        <TouchableOpacity
          onPress={() => setVideoTab('latest')}
          style={[
            styles.segmentBtn,
            {
              backgroundColor: videoTab === 'latest' ? colors.primary : colors.card,
              borderColor: videoTab === 'latest' ? colors.primary : colors.border,
            },
          ]}
        >
          <Text
            style={{
              color: videoTab === 'latest' ? '#FFFFFF' : colors.textMuted,
              fontWeight: '800',
              fontSize: 12.5,
            }}
          >
            Latest Uploads
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setVideoTab('top')}
          style={[
            styles.segmentBtn,
            {
              backgroundColor: videoTab === 'top' ? colors.primary : colors.card,
              borderColor: videoTab === 'top' ? colors.primary : colors.border,
            },
          ]}
        >
          <Text
            style={{
              color: videoTab === 'top' ? '#FFFFFF' : colors.textMuted,
              fontWeight: '800',
              fontSize: 12.5,
            }}
          >
            Most Viewed
          </Text>
        </TouchableOpacity>
      </View>

      {videos.map((vid) => (
        <SpringPressable
          key={vid.videoId}
          onPress={() => Linking.openURL(vid.url).catch(() => {})}
          style={[
            styles.videoCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.thumbWrap}>
            <Image
              source={{ uri: vid.thumbnailUrl }}
              style={styles.videoThumb}
              resizeMode="cover"
            />
            <View style={styles.playOverlay}>
              <Ionicons name="play" size={14} color="#FFFFFF" />
            </View>
          </View>
          <View style={styles.videoBody}>
            <Text style={[styles.videoTitle, { color: colors.text }]} numberOfLines={2}>
              {vid.title}
            </Text>
            <View style={styles.videoMeta}>
              <Ionicons name="logo-youtube" size={14} color="#EF4444" />
              <Text style={{ color: colors.textSubtle, fontSize: 12 }}>
                {vid.views > 0
                  ? `${vid.views.toLocaleString('en-IN')} views`
                  : 'Watch on YouTube'}
              </Text>
            </View>
          </View>
        </SpringPressable>
      ))}

      {/* Social Links */}
      <View
        style={[
          styles.socialBox,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.eligLabel, { color: colors.text }]}>
          Connect With College Info
        </Text>
        <View style={styles.socialGrid}>
          {[
            { label: 'YouTube', icon: 'logo-youtube' as const, color: '#EF4444', url: socials.youtubeUrl },
            { label: 'Instagram', icon: 'logo-instagram' as const, color: '#EC4899', url: socials.instagramUrl },
            { label: 'LinkedIn', icon: 'logo-linkedin' as const, color: '#0284C7', url: socials.linkedinUrl },
            { label: 'Facebook', icon: 'logo-facebook' as const, color: '#2563EB', url: socials.facebookUrl },
          ].map((s) => (
            <TouchableOpacity
              key={s.label}
              onPress={() => Linking.openURL(s.url).catch(() => {})}
              style={[
                styles.socialTile,
                { backgroundColor: colors.cardAlt, borderColor: colors.border },
              ]}
            >
              <Ionicons name={s.icon} size={20} color={s.color} />
              <Text style={{ color: colors.text, fontSize: 12.5, fontWeight: '700' }}>
                {s.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: 16,
    paddingBottom: 112,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  heading: {
    fontSize: 23,
    fontWeight: '900',
    marginTop: 2,
  },
  adminBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  tabRow: {
    gap: 8,
    paddingVertical: 10,
  },
  tabPill: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8.5,
    borderRadius: 999,
  },
  boardCard: {
    borderWidth: 1,
    borderRadius: 22,
    overflow: 'hidden',
    marginTop: 4,
  },
  boardHeroStrip: {
    padding: 16,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 8,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  boardName: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
  },
  boardDesc: {
    fontSize: 13.2,
    lineHeight: 19,
  },
  eligBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  eligLabel: {
    fontSize: 13,
    fontWeight: '800',
  },
  timelineWrap: {
    marginTop: 14,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
    marginTop: 6,
  },
  timelineRail: {
    alignItems: 'center',
    width: 14,
    paddingTop: 6,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  line: {
    width: 2,
    flex: 1,
    marginTop: 4,
  },
  timelineItem: {
    flex: 1,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  enrollCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13.5,
    borderRadius: 14,
    marginTop: 16,
  },
  enrollCtaText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  videoHeader: {
    marginTop: 24,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '900',
    marginTop: 2,
  },
  segmentWrap: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  segmentBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  videoCard: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 10,
  },
  thumbWrap: {
    width: 130,
    height: 86,
    position: 'relative',
  },
  videoThumb: {
    width: '100%',
    height: '100%',
  },
  playOverlay: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(239, 68, 68, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoBody: {
    flex: 1,
    padding: 10,
    justifyContent: 'space-between',
  },
  videoTitle: {
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 17,
  },
  videoMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  socialBox: {
    marginTop: 16,
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
  },
  socialGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
  },
  socialTile: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
});
