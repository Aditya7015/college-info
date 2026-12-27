import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { CourseCard } from '../components/CourseCard';
import {
  AutoMarquee,
  PulseBeacon,
  ShimmerCourseSkeleton,
  SpringPressable,
} from '../components/MotionComponents';
import {
  BANNER_COUNSELING_VIBRANT,
  BANNER_MENTOR_VIBRANT,
  BANNER_PREDICTOR_VIBRANT,
  BOARD_CHOICES,
  CAMPUS_SPOTLIGHT,
  COUNSELING_HIGHLIGHTS,
  LIVE_ALLOTMENTS,
  STUDENT_REVIEWS,
} from '../data/content';
import { apiFetch, CounselingPlatform, Course, WEB_URL } from '../lib/api';
import { useTheme } from '../lib/theme';
import { useKeyboardScroll } from '../lib/useKeyboardScroll';

interface HomeScreenProps {
  platforms: CounselingPlatform[];
  courses: Course[];
  savedIds: string[];
  loading: boolean;
  refreshing: boolean;
  stats: {
    subscribersCount: string;
    totalViews: string;
    mentoredStudents: string;
    yearsExperience: string;
  };
  socials: {
    youtubeUrl: string;
    instagramUrl: string;
    facebookUrl: string;
    linkedinUrl: string;
    whatsappNumber: string;
    supportEmail: string;
  };
  onRefresh: () => void;
  onToggleSave: (id: string) => void;
  onOpenDetail: (course: Course) => void;
  onEnroll: (course: Course) => void;
  onNavigateTab: (tab: 'courses' | 'simulator' | 'explore') => void;
  onOpenAgent: () => void;
  onOpenAdmin?: () => void;
}

const CAMPUS_CARD_STEP = 248;
const HIGHLIGHT_PILL_STEP = 230;
const REVIEW_CARD_STEP = 276;

export function HomeScreen({
  courses,
  savedIds,
  loading,
  refreshing,
  stats,
  socials,
  onRefresh,
  onToggleSave,
  onOpenDetail,
  onEnroll,
  onNavigateTab,
  onOpenAgent,
  onOpenAdmin,
}: HomeScreenProps) {
  const { colors, isDark } = useTheme();
  const { width: screenWidth } = useWindowDimensions();
  const { contentPaddingBottom, scrollProps, handleInputFocus } =
    useKeyboardScroll(118);
  const heroCardWidth = Math.max(280, screenWidth - 32);
  const heroRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [heroIdx, setHeroIdx] = useState(0);
  const [allotmentIdx, setAllotmentIdx] = useState(0);
  const allotmentSlide = useRef(new Animated.Value(0)).current;
  const adminTapRef = useRef<{ count: number; timer?: ReturnType<typeof setTimeout> }>({
    count: 0,
  });

  const [selectedBoards, setSelectedBoards] = useState<string[]>(['josaa', 'csab']);
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadRank, setLeadRank] = useState('');
  const [leadBoard, setLeadBoard] = useState('JoSAA + CSAB');
  const [leadSubmitting, setLeadSubmitting] = useState(false);

  const heroSlides = useMemo(
    () => [
      {
        key: 'hero-counseling',
        badge: '2026 COUNSELING',
        badgeIcon: 'sparkles' as const,
        badgeAccent: '#FDE047',
        title: 'Turn JEE Rank Into Dream Seat',
        subtitle: 'JoSAA, CSAB & AKTU choice filling',
        stat: '5,000+ Mentored • 4.9★',
        cta: 'Explore Plans',
        ctaColor: '#1D4ED8',
        image: BANNER_COUNSELING_VIBRANT,
        scrim: ['rgba(15, 39, 108, 0.45)', 'rgba(15, 39, 108, 0.08)', 'transparent'] as const,
        onPress: () => onNavigateTab('courses'),
      },
      {
        key: 'hero-predictor',
        badge: 'AI RANK ENGINE',
        badgeIcon: 'analytics' as const,
        badgeAccent: '#6EE7B7',
        title: 'Predict IIT, NIT & IIIT Cutoffs',
        subtitle: 'Safe & dream branches in seconds',
        stat: '8+ Counseling Boards',
        cta: 'Open Predictor',
        ctaColor: '#047857',
        image: BANNER_PREDICTOR_VIBRANT,
        scrim: ['rgba(4, 78, 59, 0.45)', 'rgba(4, 78, 59, 0.08)', 'transparent'] as const,
        onPress: () => onNavigateTab('simulator'),
      },
      {
        key: 'hero-mentors',
        badge: `${stats.mentoredStudents} TRUSTED`,
        badgeIcon: 'school' as const,
        badgeAccent: '#FDBA74',
        title: 'Personal AI & Senior Mentors',
        subtitle: 'Round-by-round guidance on demand',
        stat: `${stats.yearsExperience} Experience`,
        cta: 'Ask AI Mentor',
        ctaColor: '#4338CA',
        image: BANNER_MENTOR_VIBRANT,
        scrim: ['rgba(49, 46, 129, 0.45)', 'rgba(49, 46, 129, 0.08)', 'transparent'] as const,
        onPress: onOpenAgent,
      },
    ],
    [stats.mentoredStudents, stats.yearsExperience, onNavigateTab, onOpenAgent],
  );

  useEffect(() => {
    const id = setInterval(() => {
      setHeroIdx((prev) => {
        const next = (prev + 1) % 3;
        heroRef.current?.scrollTo({
          x: next * (heroCardWidth + 12),
          animated: true,
        });
        return next;
      });

      allotmentSlide.setValue(8);
      setAllotmentIdx((prev) => (prev + 1) % LIVE_ALLOTMENTS.length);
      Animated.spring(allotmentSlide, {
        toValue: 0,
        useNativeDriver: true,
        speed: 18,
      }).start();
    }, 4200);

    return () => clearInterval(id);
  }, [heroCardWidth, allotmentSlide]);

  const handleFooterSecretTap = () => {
    if (!onOpenAdmin) return;
    if (adminTapRef.current.timer) clearTimeout(adminTapRef.current.timer);
    adminTapRef.current.count += 1;
    if (adminTapRef.current.count >= 5) {
      adminTapRef.current.count = 0;
      onOpenAdmin();
      return;
    }
    adminTapRef.current.timer = setTimeout(() => {
      adminTapRef.current.count = 0;
    }, 2200);
  };

  const toggleBoard = (key: string) => {
    setSelectedBoards((prev) =>
      prev.includes(key)
        ? prev.length > 1
          ? prev.filter((k) => k !== key)
          : prev
        : [...prev, key],
    );
  };

  const bundleSummary = useMemo(() => {
    const hasJosaa = selectedBoards.includes('josaa');
    const hasCsab = selectedBoards.includes('csab');
    const rawTotal = selectedBoards.reduce((sum, key) => {
      const found = BOARD_CHOICES.find((b) => b.key === key);
      return sum + (found?.price ?? 0);
    }, 0);

    let discount = 0;
    let recommendedCourse: Course | undefined;
    if (hasJosaa && hasCsab) {
      discount += 299;
      recommendedCourse = courses.find((c) => c.slug === 'josaa-csab-super-combo');
    } else {
      recommendedCourse =
        courses.find((c) => c.slug.includes(selectedBoards[0])) ?? courses[0];
    }
    if (selectedBoards.length >= 3) discount += 200;

    return {
      rawTotal,
      discount,
      finalTotal: Math.max(499, rawTotal - discount),
      recommendedCourse,
    };
  }, [selectedBoards, courses]);

  const featuredCourses = useMemo(() => courses.slice(0, 6), [courses]);
  const activeAllotment = LIVE_ALLOTMENTS[allotmentIdx];

  const submitLead = async () => {
    if (!leadName.trim() || leadPhone.trim().length < 8) {
      Alert.alert('Required Fields', 'Please enter your name and 10-digit mobile number.');
      return;
    }
    setLeadSubmitting(true);
    try {
      await apiFetch('/leads', {
        method: 'POST',
        body: JSON.stringify({
          name: leadName.trim(),
          phone: leadPhone.trim(),
          examRank: leadRank.trim() || undefined,
          targetCounseling: leadBoard,
        }),
      });
      setLeadName('');
      setLeadPhone('');
      setLeadRank('');
      Alert.alert(
        'Callback Requested!',
        'A senior College Info counselor will contact you shortly on WhatsApp/Phone.',
      );
    } catch (err) {
      Alert.alert(
        'Submission Error',
        err instanceof Error ? err.message : 'Unable to save request.',
      );
    } finally {
      setLeadSubmitting(false);
    }
  };

  return (
    <ScrollView
      {...scrollProps}
      contentContainerStyle={[styles.scrollContent, { paddingBottom: contentPaddingBottom }]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Flagship Swipeable EdTech Hero Carousel */}
      <View style={styles.heroCarouselWrap}>
        <ScrollView
          ref={heroRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={heroCardWidth + 12}
          decelerationRate="fast"
          contentContainerStyle={styles.heroCarouselContent}
          onMomentumScrollEnd={(e) => {
            const idx = Math.round(
              e.nativeEvent.contentOffset.x / (heroCardWidth + 12),
            );
            setHeroIdx(Math.max(0, Math.min(2, idx)));
          }}
        >
          {heroSlides.map((slide) => (
            <TouchableOpacity
              key={slide.key}
              activeOpacity={0.94}
              onPress={slide.onPress}
              style={[styles.heroBannerCard, { width: heroCardWidth }]}
            >
              <Image source={slide.image} style={styles.heroBg} resizeMode="cover" />
              <LinearGradient
                colors={slide.scrim}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.heroSlideGradient}
              >
                <View style={styles.heroPill}>
                  <Ionicons name={slide.badgeIcon} size={11.5} color={slide.badgeAccent} />
                  <Text style={styles.heroPillText}>{slide.badge}</Text>
                </View>

                <View style={styles.heroCopyBlock}>
                  <Text style={styles.heroTitle} numberOfLines={2}>
                    {slide.title}
                  </Text>
                  <Text style={styles.heroSubtitle} numberOfLines={1}>
                    {slide.subtitle}
                  </Text>
                </View>

                <View style={styles.heroBottomRow}>
                  <View style={styles.heroSlideCta}>
                    <Text style={[styles.heroSlideCtaText, { color: slide.ctaColor }]}>
                      {slide.cta}
                    </Text>
                    <Ionicons name="arrow-forward" size={13.5} color={slide.ctaColor} />
                  </View>
                  <Text style={styles.heroStatText} numberOfLines={1}>
                    {slide.stat}
                  </Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Clean Pagination Dots Below Carousel */}
        <View style={styles.dotsRow}>
          {heroSlides.map((s, d) => (
            <TouchableOpacity
              key={s.key}
              onPress={() => {
                setHeroIdx(d);
                heroRef.current?.scrollTo({
                  x: d * (heroCardWidth + 12),
                  animated: true,
                });
              }}
              style={[
                styles.dotItem,
                d === heroIdx
                  ? [styles.dotActive, { backgroundColor: colors.primary }]
                  : [styles.dotIdle, { backgroundColor: colors.border }],
              ]}
            />
          ))}
        </View>

        {/* Standalone Live Allotment Ticker Strip */}
        <Animated.View
          style={[
            styles.allotmentStrip,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              transform: [{ translateY: allotmentSlide }],
            },
          ]}
        >
          <PulseBeacon color="#10B981" size={8} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.allotmentStudent, { color: colors.textSubtle }]}>
              {activeAllotment.student} • {activeAllotment.round}
            </Text>
            <Text
              style={[styles.allotmentCollege, { color: colors.text }]}
              numberOfLines={1}
            >
              Allotted: {activeAllotment.college}
            </Text>
          </View>
          <View style={styles.allotmentBadge}>
            <Text style={styles.allotmentBadgeText}>{activeAllotment.badge}</Text>
          </View>
        </Animated.View>
      </View>

      {/* 2. Quick Feature Bento Dock */}
      <View style={styles.quickGrid}>
        {[
          {
            label: 'Predictor',
            icon: 'calculator' as const,
            fg: '#2563EB',
            bg: isDark ? 'rgba(37,99,235,0.18)' : '#EFF6FF',
            onPress: () => onNavigateTab('simulator'),
          },
          {
            label: `${courses.length || 9} Plans`,
            icon: 'school' as const,
            fg: '#7C3AED',
            bg: isDark ? 'rgba(124,58,237,0.18)' : '#F5F3FF',
            onPress: () => onNavigateTab('courses'),
          },
          {
            label: 'Boards',
            icon: 'compass' as const,
            fg: '#059669',
            bg: isDark ? 'rgba(5,150,105,0.18)' : '#ECFDF5',
            onPress: () => onNavigateTab('explore'),
          },
          {
            label: 'AI Mentor',
            icon: 'sparkles' as const,
            fg: '#0891B2',
            bg: isDark ? 'rgba(8,145,178,0.18)' : '#ECFEFF',
            onPress: onOpenAgent,
          },
        ].map((tile) => (
          <SpringPressable
            key={tile.label}
            onPress={tile.onPress}
            style={[
              styles.quickTile,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={[styles.quickIconWell, { backgroundColor: tile.bg }]}>
              <Ionicons name={tile.icon} size={20} color={tile.fg} />
            </View>
            <Text style={[styles.quickLabel, { color: colors.text }]}>
              {tile.label}
            </Text>
          </SpringPressable>
        ))}
      </View>

      {/* 3. Authority & Trust 2x2 Bento Grid */}
      <View style={styles.trustGrid}>
        {[
          {
            value: stats.mentoredStudents,
            label: 'Students Mentored',
            icon: 'ribbon' as const,
            accent: colors.primary,
            tint: colors.primarySoft,
          },
          {
            value: stats.totalViews,
            label: 'YouTube Views',
            icon: 'play-circle' as const,
            accent: '#EF4444',
            tint: isDark ? 'rgba(239,68,68,0.16)' : '#FEE2E2',
          },
          {
            value: stats.subscribersCount,
            label: 'Community Subs',
            icon: 'people' as const,
            accent: colors.amber,
            tint: colors.amberSoft,
          },
          {
            value: stats.yearsExperience,
            label: 'Counseling Trust',
            icon: 'shield-checkmark' as const,
            accent: colors.emerald,
            tint: colors.emeraldSoft,
          },
        ].map((card) => (
          <View
            key={card.label}
            style={[
              styles.trustBento,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={[styles.trustIconBox, { backgroundColor: card.tint }]}>
              <Ionicons name={card.icon} size={17} color={card.accent} />
            </View>
            <Text style={[styles.trustNum, { color: colors.text }]}>
              {card.value}
            </Text>
            <Text style={[styles.trustLabel, { color: colors.textSubtle }]}>
              {card.label}
            </Text>
          </View>
        ))}
      </View>

      {/* 4. Horizontal Snap Carousel of Top Counseling Passes (Native Storefront Feel!) */}
      <View style={styles.carouselSection}>
        <View style={styles.sectionHeadPad}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.eyebrow, { color: colors.primary }]}>
              FEATURED PASSES
            </Text>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Counseling Plans (Swipe →)
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => onNavigateTab('courses')}
            style={[styles.seeAllPill, { backgroundColor: colors.primarySoft }]}
          >
            <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '800' }}>
              See All ({courses.length})
            </Text>
            <Ionicons name="arrow-forward" size={13} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {loading && courses.length === 0 ? (
          <View style={{ paddingHorizontal: 16 }}>
            <ShimmerCourseSkeleton />
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={314}
            decelerationRate="fast"
            contentContainerStyle={styles.horizontalPlansList}
          >
            {featuredCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                cardWidth={300}
                isSaved={savedIds.includes(course.id)}
                onToggleSave={onToggleSave}
                onOpenDetail={onOpenDetail}
                onEnroll={onEnroll}
              />
            ))}
          </ScrollView>
        )}
      </View>

      {/* 5. Dual-Direction Target Campuses & Counseling Highlights */}
      <View style={styles.marqueeSection}>
        <View style={styles.sectionHeadPad}>
          <View>
            <Text style={[styles.eyebrow, { color: colors.primary }]}>
              TARGET INSTITUTES
            </Text>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              IITs, NITs & Top State Colleges
            </Text>
          </View>
          <TouchableOpacity onPress={() => onNavigateTab('explore')}>
            <Text style={[styles.linkText, { color: colors.primary }]}>
              Boards →
            </Text>
          </TouchableOpacity>
        </View>

        <AutoMarquee
          contentWidth={CAMPUS_SPOTLIGHT.length * CAMPUS_CARD_STEP}
          direction="left"
          durationMs={26000}
        >
          <View style={styles.marqueeRow}>
            {CAMPUS_SPOTLIGHT.map((campus) => (
              <TouchableOpacity
                key={campus.name}
                activeOpacity={0.9}
                onPress={() => onNavigateTab('explore')}
                style={[
                  styles.campusCard,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <Image source={campus.image} style={styles.campusImg} resizeMode="cover" />
                <LinearGradient
                  colors={['transparent', 'rgba(15,23,42,0.92)']}
                  style={styles.campusShade}
                >
                  <Text style={styles.campusBoard}>{campus.board}</Text>
                  <Text style={styles.campusName} numberOfLines={1}>
                    {campus.name}
                  </Text>
                  <Text style={styles.campusTag} numberOfLines={1}>
                    {campus.tag}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </View>
        </AutoMarquee>

        <View style={{ marginTop: 10 }}>
          <AutoMarquee
            contentWidth={COUNSELING_HIGHLIGHTS.length * HIGHLIGHT_PILL_STEP}
            direction="right"
            durationMs={22000}
          >
            <View style={styles.marqueeRow}>
              {COUNSELING_HIGHLIGHTS.map((item) => (
                <TouchableOpacity
                  key={item.label}
                  onPress={() => onNavigateTab('explore')}
                  style={[
                    styles.highlightChip,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                >
                  <View style={[styles.chipDot, { backgroundColor: item.color }]} />
                  <View>
                    <Text style={[styles.chipTitle, { color: colors.text }]}>
                      {item.label}
                    </Text>
                    <Text style={[styles.chipSub, { color: colors.textSubtle }]} numberOfLines={1}>
                      {item.detail}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </AutoMarquee>
        </View>
      </View>

      {/* 6. Interactive Smart Combo Calculator */}
      <View style={styles.section}>
        <View
          style={[
            styles.cardBox,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.eyebrow, { color: colors.primary }]}>
            SMART COMBO BUILDER
          </Text>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Mix Boards & Save Automatically
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 4 }}>
            Select the counselings you need to see instant combo pricing.
          </Text>

          <View style={styles.boardChipGrid}>
            {BOARD_CHOICES.map((b) => {
              const active = selectedBoards.includes(b.key);
              return (
                <TouchableOpacity
                  key={b.key}
                  onPress={() => toggleBoard(b.key)}
                  style={[
                    styles.boardChip,
                    {
                      backgroundColor: active ? colors.primarySoft : colors.cardAlt,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Ionicons
                    name={active ? 'checkmark-circle' : 'ellipse-outline'}
                    size={16}
                    color={active ? colors.primary : colors.textSubtle}
                  />
                  <Text
                    style={{
                      fontSize: 12.2,
                      fontWeight: '700',
                      color: active ? colors.primaryDark : colors.text,
                    }}
                  >
                    {b.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View
            style={[
              styles.bundleSummaryBox,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.bundleRow}>
              <Text style={{ color: colors.textMuted, fontSize: 13 }}>
                Selected ({selectedBoards.length} rounds)
              </Text>
              <Text style={{ color: colors.text, fontWeight: '700' }}>
                ₹{bundleSummary.rawTotal}
              </Text>
            </View>
            {bundleSummary.discount > 0 && (
              <View style={styles.bundleRow}>
                <Text style={{ color: colors.emerald, fontSize: 13, fontWeight: '700' }}>
                  Combo Savings Applied
                </Text>
                <Text style={{ color: colors.emerald, fontWeight: '800' }}>
                  -₹{bundleSummary.discount}
                </Text>
              </View>
            )}
            <View style={[styles.bundleRow, { marginTop: 4 }]}>
              <Text style={{ color: colors.text, fontSize: 15, fontWeight: '900' }}>
                Smart Matched Price
              </Text>
              <Text style={{ color: colors.primary, fontSize: 20, fontWeight: '900' }}>
                ₹{bundleSummary.recommendedCourse?.priceInr ?? bundleSummary.finalTotal}
              </Text>
            </View>

            {bundleSummary.recommendedCourse && (
              <TouchableOpacity
                onPress={() => onEnroll(bundleSummary.recommendedCourse!)}
                activeOpacity={0.85}
              >
                <LinearGradient
                  colors={['#2563EB', '#0891B2']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.primaryFullBtn}
                >
                  <Text style={styles.primaryFullBtnText}>
                    Enroll: {bundleSummary.recommendedCourse.title}
                  </Text>
                  <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
                </LinearGradient>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {/* 7. Verified Student Outcomes */}
      <View style={styles.marqueeSection}>
        <View style={styles.sectionHeadPad}>
          <View>
            <Text style={[styles.eyebrow, { color: colors.primary }]}>
              VERIFIED OUTCOMES
            </Text>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Student Seat Upgrades
            </Text>
          </View>
        </View>

        <AutoMarquee
          contentWidth={STUDENT_REVIEWS.length * REVIEW_CARD_STEP}
          direction="left"
          durationMs={29000}
        >
          <View style={styles.marqueeRow}>
            {STUDENT_REVIEWS.map((rev) => (
              <View
                key={rev.name}
                style={[
                  styles.reviewCard,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <View style={styles.reviewHeader}>
                  <View style={styles.avatarRow}>
                    <LinearGradient
                      colors={['#2563EB', '#0891B2']}
                      style={styles.avatarCircle}
                    >
                      <Text style={styles.avatarText}>{rev.initials}</Text>
                    </LinearGradient>
                    <View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Text style={[styles.reviewName, { color: colors.text }]}>
                          {rev.name}
                        </Text>
                        <Ionicons name="checkmark-circle" size={13} color={colors.emerald} />
                      </View>
                      <Text style={{ color: colors.primary, fontSize: 11, fontWeight: '700' }}>
                        {rev.college}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Ionicons key={s} name="star" size={12} color="#FBBF24" />
                  ))}
                  <View style={[styles.boardTag, { backgroundColor: colors.emeraldSoft }]}>
                    <Text style={{ color: colors.emerald, fontSize: 10, fontWeight: '800' }}>
                      {rev.board}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.reviewText, { color: colors.textMuted }]}>
                  &ldquo;{rev.text}&rdquo;
                </Text>
              </View>
            ))}
          </View>
        </AutoMarquee>
      </View>

      {/* 8. Free Mentor Callback */}
      <View style={styles.section}>
        <View
          style={[
            styles.cardBox,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.eyebrow, { color: colors.primary }]}>
            FREE 1-ON-1 CALLBACK
          </Text>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Need Rank or Branch Advice?
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 4, marginBottom: 12 }}>
            Share your JEE rank & WhatsApp number. Our mentor team replies with realistic targets.
          </Text>

          <TextInput
            value={leadName}
            onChangeText={setLeadName}
            onFocus={handleInputFocus}
            placeholder="Your Name"
            placeholderTextColor={colors.textSubtle}
            style={[
              styles.input,
              { color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt },
            ]}
          />
          <TextInput
            value={leadPhone}
            onChangeText={setLeadPhone}
            onFocus={handleInputFocus}
            keyboardType="phone-pad"
            placeholder="WhatsApp Mobile Number"
            placeholderTextColor={colors.textSubtle}
            style={[
              styles.input,
              { color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt },
            ]}
          />
          <TextInput
            value={leadRank}
            onChangeText={setLeadRank}
            onFocus={handleInputFocus}
            placeholder="JEE Rank / Percentile (Optional)"
            placeholderTextColor={colors.textSubtle}
            style={[
              styles.input,
              { color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt },
            ]}
          />
          <TextInput
            value={leadBoard}
            onChangeText={setLeadBoard}
            onFocus={handleInputFocus}
            placeholder="Target Counseling (e.g. JoSAA + CSAB / AKTU)"
            placeholderTextColor={colors.textSubtle}
            style={[
              styles.input,
              { color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt },
            ]}
          />

          <TouchableOpacity onPress={submitLead} disabled={leadSubmitting} activeOpacity={0.85}>
            <LinearGradient
              colors={['#059669', '#10B981']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.primaryFullBtn}
            >
              {leadSubmitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="call" size={17} color="#FFFFFF" />
                  <Text style={styles.primaryFullBtnText}>Request Free Mentor Callback</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>

      {/* 9. Brand Guarantee & Social Footer */}
      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={handleFooterSecretTap}
          onLongPress={onOpenAdmin}
          delayLongPress={900}
          style={[styles.guaranteePill, { backgroundColor: colors.emeraldSoft }]}
        >
          <Ionicons name="shield-checkmark" size={14} color={colors.emerald} />
          <Text style={{ color: colors.emerald, fontSize: 11.5, fontWeight: '800' }}>
            Official College Info • Razorpay Live Verified
          </Text>
        </TouchableOpacity>

        <View style={styles.socialRow}>
          {[
            { icon: 'logo-youtube' as const, color: '#EF4444', url: socials.youtubeUrl },
            { icon: 'logo-instagram' as const, color: '#EC4899', url: socials.instagramUrl },
            { icon: 'logo-linkedin' as const, color: '#0284C7', url: socials.linkedinUrl },
            { icon: 'logo-facebook' as const, color: '#2563EB', url: socials.facebookUrl },
          ].map((s, idx) => (
            <TouchableOpacity
              key={idx}
              onPress={() => Linking.openURL(s.url).catch(() => {})}
              style={[
                styles.socialBtn,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Ionicons name={s.icon} size={19} color={s.color} />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.policyRow}>
          <TouchableOpacity onPress={() => Linking.openURL(`${WEB_URL}/terms`).catch(() => {})}>
            <Text style={[styles.policyLink, { color: colors.textSubtle }]}>Terms</Text>
          </TouchableOpacity>
          <Text style={{ color: colors.textSubtle }}>•</Text>
          <TouchableOpacity onPress={() => Linking.openURL(`${WEB_URL}/privacy`).catch(() => {})}>
            <Text style={[styles.policyLink, { color: colors.textSubtle }]}>Privacy</Text>
          </TouchableOpacity>
          <Text style={{ color: colors.textSubtle }}>•</Text>
          <TouchableOpacity onPress={() => Linking.openURL(`${WEB_URL}/refund-policy`).catch(() => {})}>
            <Text style={[styles.policyLink, { color: colors.textSubtle }]}>Refund Policy</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 118,
  },
  heroCarouselWrap: {
    marginTop: 12,
  },
  heroCarouselContent: {
    paddingHorizontal: 16,
    gap: 12,
  },
  heroBannerCard: {
    height: 190,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#1E3A8A',
    shadowColor: '#0F172A',
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 5,
  },
  heroBg: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  heroSlideGradient: {
    flex: 1,
    padding: 16,
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.34)',
  },
  heroPillText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  heroCopyBlock: {
    maxWidth: '64%',
    gap: 4,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
    lineHeight: 24,
    letterSpacing: -0.3,
    textShadowColor: 'rgba(15, 23, 42, 0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  heroSubtitle: {
    color: 'rgba(255, 255, 255, 0.92)',
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
  heroBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  heroSlideCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 11,
    shadowColor: '#0F172A',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  heroSlideCtaText: {
    fontSize: 12,
    fontWeight: '900',
  },
  heroStatText: {
    color: 'rgba(255, 255, 255, 0.88)',
    fontSize: 10.5,
    fontWeight: '700',
  },
  allotmentStrip: {
    marginHorizontal: 16,
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  allotmentStudent: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  allotmentCollege: {
    fontSize: 12.8,
    fontWeight: '800',
    marginTop: 1,
  },
  allotmentBadge: {
    backgroundColor: '#10B981',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  allotmentBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
  },
  dotItem: {
    height: 5,
    borderRadius: 3,
  },
  dotActive: {
    width: 20,
  },
  dotIdle: {
    width: 6,
  },
  quickGrid: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    marginTop: 16,
  },
  quickTile: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 18,
    paddingVertical: 13,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 7,
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  quickIconWell: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  trustGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingHorizontal: 16,
    marginTop: 14,
  },
  trustBento: {
    width: '48.4%',
    borderWidth: 1,
    borderRadius: 20,
    padding: 14,
  },
  trustIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trustNum: {
    fontSize: 19,
    fontWeight: '900',
    marginTop: 10,
  },
  trustLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 1,
  },
  carouselSection: {
    marginTop: 22,
  },
  horizontalPlansList: {
    paddingHorizontal: 16,
    gap: 14,
  },
  seeAllPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  marqueeSection: {
    marginTop: 24,
  },
  sectionHeadPad: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 12,
  },
  marqueeRow: {
    flexDirection: 'row',
    gap: 12,
    paddingRight: 12,
  },
  campusCard: {
    width: 236,
    height: 146,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  campusImg: {
    width: '100%',
    height: '100%',
  },
  campusShade: {
    ...StyleSheet.absoluteFill,
    padding: 11,
    justifyContent: 'flex-end',
  },
  campusBoard: {
    color: '#67E8F9',
    fontSize: 9.5,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  campusName: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '900',
    marginTop: 1,
  },
  campusTag: {
    color: 'rgba(226, 232, 240, 0.85)',
    fontSize: 10.5,
    marginTop: 1,
  },
  highlightChip: {
    width: 218,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  chipDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  chipTitle: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  chipSub: {
    fontSize: 10.5,
    marginTop: 1,
    maxWidth: 175,
  },
  section: {
    paddingHorizontal: 16,
    marginTop: 24,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '900',
    marginTop: 2,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '800',
  },
  cardBox: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
  },
  boardChipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  boardChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8.5,
    borderRadius: 12,
    borderWidth: 1,
  },
  bundleSummaryBox: {
    marginTop: 16,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 6,
  },
  bundleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  primaryFullBtn: {
    marginTop: 10,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryFullBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    flexShrink: 1,
  },
  reviewCard: {
    width: 264,
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
  },
  reviewName: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 10,
  },
  boardTag: {
    marginLeft: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  reviewText: {
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
    marginBottom: 10,
  },
  footer: {
    marginTop: 28,
    paddingTop: 22,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  guaranteePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  socialRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  socialBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  policyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 16,
  },
  policyLink: {
    fontSize: 12,
    fontWeight: '600',
  },
});
