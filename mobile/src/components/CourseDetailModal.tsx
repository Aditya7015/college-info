import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { getCourseCoverImage } from '../data/content';
import { Course, parseFeatures } from '../lib/api';
import { useTheme } from '../lib/theme';

interface CourseDetailModalProps {
  course: Course | null;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onClose: () => void;
  onEnroll: (course: Course) => void;
}

export function CourseDetailModal({
  course,
  isSaved,
  onToggleSave,
  onClose,
  onEnroll,
}: CourseDetailModalProps) {
  const { colors } = useTheme();
  if (!course) return null;

  const features = parseFeatures(course.featuresJson);
  const coverImage = getCourseCoverImage(course);

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: colors.card }]}>
          <View style={styles.imageHeader}>
            <Image source={coverImage} style={styles.cover} resizeMode="cover" />
            <View style={styles.overlayButtons}>
              <TouchableOpacity
                onPress={() => onToggleSave(course.id)}
                style={styles.circleBtn}
              >
                <Ionicons
                  name={isSaved ? 'heart' : 'heart-outline'}
                  size={20}
                  color={isSaved ? '#F43F5E' : '#0F172A'}
                />
              </TouchableOpacity>
              <TouchableOpacity onPress={onClose} style={styles.circleBtn}>
                <Ionicons name="close" size={20} color="#0F172A" />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.body}>
            <View style={styles.pillsRow}>
              <View style={[styles.pill, { backgroundColor: colors.primarySoft }]}>
                <Text style={[styles.pillText, { color: colors.primary }]}>
                  {course.badge || course.platform?.shortTag || 'Counseling Plan'}
                </Text>
              </View>
              <View style={[styles.pill, { backgroundColor: colors.emeraldSoft }]}>
                <Text style={[styles.pillText, { color: colors.emerald }]}>
                  5+ Years Proven Method
                </Text>
              </View>
            </View>

            <Text style={[styles.title, { color: colors.text }]}>{course.title}</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              {course.subtitle}
            </Text>

            <Text style={[styles.sectionHeading, { color: colors.text }]}>
              What You Get Inside This Plan
            </Text>
            <View style={styles.listWrap}>
              {features.map((item, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.listItem,
                    { backgroundColor: colors.cardAlt, borderColor: colors.border },
                  ]}
                >
                  <Ionicons name="checkmark-circle" size={18} color={colors.emerald} />
                  <Text style={[styles.listText, { color: colors.text }]}>{item}</Text>
                </View>
              ))}
            </View>
          </ScrollView>

          <View
            style={[
              styles.bottomBar,
              { borderTopColor: colors.border, backgroundColor: colors.card },
            ]}
          >
            <View>
              <Text style={[styles.priceLabel, { color: colors.textSubtle }]}>
                Complete Counseling Pass
              </Text>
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
            </View>

            <TouchableOpacity
              onPress={() => {
                onClose();
                onEnroll(course);
              }}
              style={[styles.ctaBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={styles.ctaText}>Proceed to Checkout</Text>
              <Ionicons name="shield-checkmark" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.7)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    maxHeight: '90%',
    overflow: 'hidden',
  },
  imageHeader: {
    height: 165,
    position: 'relative',
  },
  cover: {
    width: '100%',
    height: '100%',
  },
  overlayButtons: {
    position: 'absolute',
    top: 14,
    right: 14,
    flexDirection: 'row',
    gap: 10,
  },
  circleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: 20,
    paddingBottom: 28,
  },
  pillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    lineHeight: 28,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 20,
    marginBottom: 10,
  },
  listWrap: {
    gap: 8,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  listText: {
    fontSize: 13.5,
    fontWeight: '500',
    flex: 1,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  priceLabel: {
    fontSize: 11,
    fontWeight: '600',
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
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 14,
  },
  ctaText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
});
