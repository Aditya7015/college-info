import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { getCourseCoverImage } from '../data/content';
import { Course, parseFeatures } from '../lib/api';
import { useTheme } from '../lib/theme';
import { SpringPressable } from './MotionComponents';

interface CourseCardProps {
  course: Course;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onOpenDetail: (course: Course) => void;
  onEnroll: (course: Course) => void;
  cardWidth?: number;
}

export function CourseCard({
  course,
  isSaved,
  onToggleSave,
  onOpenDetail,
  onEnroll,
  cardWidth,
}: CourseCardProps) {
  const { colors } = useTheme();
  const features = parseFeatures(course.featuresJson).slice(0, 3);
  const coverImg = getCourseCoverImage(course);
  const discountPct =
    course.originalPriceInr > course.priceInr
      ? Math.round(
          ((course.originalPriceInr - course.priceInr) / course.originalPriceInr) *
            100,
        )
      : 0;

  return (
    <SpringPressable
      onPress={() => onOpenDetail(course)}
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: course.isFeatured ? colors.primary : colors.border,
          width: cardWidth,
          marginBottom: cardWidth ? 4 : 16,
        },
      ]}
    >
      {/* Campus Visual Cover Header */}
      <View style={styles.coverWrap}>
        <Image source={coverImg} style={styles.coverImg} resizeMode="cover" />
        <LinearGradient
          colors={[
            'rgba(15, 23, 42, 0.25)',
            'rgba(15, 23, 42, 0.55)',
            'rgba(15, 23, 42, 0.92)',
          ]}
          style={styles.coverOverlay}
        >
          <View style={styles.coverTopRow}>
            <View style={styles.badgeGroup}>
              <View style={styles.glassBadge}>
                <Ionicons name="sparkles" size={11} color="#FDE68A" />
                <Text style={styles.glassBadgeText} numberOfLines={1}>
                  {course.badge ?? course.platform?.shortTag ?? 'Counseling Pass'}
                </Text>
              </View>
              {discountPct > 0 && (
                <View style={styles.discountChip}>
                  <Text style={styles.discountChipText}>{discountPct}% OFF</Text>
                </View>
              )}
            </View>

            <TouchableOpacity
              onPress={() => onToggleSave(course.id)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.heartCircle}
            >
              <Ionicons
                name={isSaved ? 'heart' : 'heart-outline'}
                size={17}
                color={isSaved ? '#FB7185' : '#FFFFFF'}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.coverBottomRow}>
            <View style={styles.ratingPill}>
              <Ionicons name="star" size={11} color="#FBBF24" />
              <Text style={styles.ratingText}>4.9 • 5,000+ Mentored</Text>
            </View>
            {course.isFeatured && (
              <View style={styles.featuredPill}>
                <Text style={styles.featuredPillText}>POPULAR</Text>
              </View>
            )}
          </View>
        </LinearGradient>
      </View>

      {/* Content Body */}
      <View style={styles.body}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
          {course.title}
        </Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]} numberOfLines={2}>
          {course.subtitle}
        </Text>

        <View style={styles.featuresWrap}>
          {features.map((feat, i) => (
            <View key={i} style={styles.featureRow}>
              <View style={[styles.checkDot, { backgroundColor: colors.emeraldSoft }]}>
                <Ionicons name="checkmark" size={11} color={colors.emerald} />
              </View>
              <Text
                style={[styles.featureText, { color: colors.textMuted }]}
                numberOfLines={1}
              >
                {feat}
              </Text>
            </View>
          ))}
        </View>

        <View style={[styles.footerRow, { borderTopColor: colors.border }]}>
          <View>
            <View style={styles.priceRow}>
              <Text style={[styles.price, { color: colors.text }]}>
                ₹{course.priceInr}
              </Text>
              {course.originalPriceInr > course.priceInr && (
                <Text style={[styles.origPrice, { color: colors.textSubtle }]}>
                  ₹{course.originalPriceInr}
                </Text>
              )}
            </View>
            <View style={styles.instantRow}>
              <Ionicons name="shield-checkmark" size={12} color={colors.emerald} />
              <Text style={[styles.instantNote, { color: colors.emerald }]}>
                Instant Razorpay Pass
              </Text>
            </View>
          </View>

          <TouchableOpacity onPress={() => onEnroll(course)} activeOpacity={0.85}>
            <LinearGradient
              colors={['#2563EB', '#0891B2']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.enrollBtn}
            >
              <Text style={styles.enrollText}>Enroll Now</Text>
              <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </SpringPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#0F172A',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  coverWrap: {
    height: 126,
    width: '100%',
    position: 'relative',
  },
  coverImg: {
    width: '100%',
    height: '100%',
  },
  coverOverlay: {
    ...StyleSheet.absoluteFill,
    padding: 12,
    justifyContent: 'space-between',
  },
  coverTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  glassBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  glassBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  discountChip: {
    backgroundColor: '#10B981',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  discountChipText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  heartCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    color: '#F1F5F9',
    fontSize: 11,
    fontWeight: '700',
  },
  featuredPill: {
    backgroundColor: 'rgba(37, 99, 235, 0.9)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  featuredPillText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  body: {
    padding: 15,
  },
  title: {
    fontSize: 17.5,
    fontWeight: '900',
    lineHeight: 22,
  },
  subtitle: {
    fontSize: 12.8,
    lineHeight: 18,
    marginTop: 4,
  },
  featuresWrap: {
    marginTop: 12,
    gap: 7,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    fontSize: 12.5,
    fontWeight: '500',
    flex: 1,
  },
  footerRow: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  price: {
    fontSize: 22,
    fontWeight: '900',
  },
  origPrice: {
    fontSize: 13,
    textDecorationLine: 'line-through',
  },
  instantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  instantNote: {
    fontSize: 11,
    fontWeight: '700',
  },
  enrollBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 14,
  },
  enrollText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
});
