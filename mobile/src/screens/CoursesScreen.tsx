import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { CourseCard } from '../components/CourseCard';
import { Course } from '../lib/api';
import { useTheme } from '../lib/theme';
import { useKeyboardScroll } from '../lib/useKeyboardScroll';

interface CoursesScreenProps {
  courses: Course[];
  savedIds: string[];
  refreshing: boolean;
  onRefresh: () => void;
  onToggleSave: (id: string) => void;
  onOpenDetail: (course: Course) => void;
  onEnroll: (course: Course) => void;
}

const FILTERS = ['All', 'Saved', 'Combos', 'National', 'State'] as const;

export function CoursesScreen({
  courses,
  savedIds,
  refreshing,
  onRefresh,
  onToggleSave,
  onOpenDetail,
  onEnroll,
}: CoursesScreenProps) {
  const { colors } = useTheme();
  const { contentPaddingBottom, scrollProps, handleInputFocus } =
    useKeyboardScroll(112);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((c) => {
      const slug = c.slug.toLowerCase();
      if (filter === 'Saved' && !savedIds.includes(c.id)) return false;
      if (filter === 'Combos' && !slug.includes('combo') && !c.isFeatured) return false;
      if (filter === 'National' && !slug.includes('josaa') && !slug.includes('csab')) return false;
      if (filter === 'State' && !/aktu|ipu|mpdte|hstes|jac/i.test(`${c.title} ${slug}`)) {
        return false;
      }

      if (!q) return true;
      return `${c.title} ${c.subtitle} ${c.badge ?? ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [courses, savedIds, filter, query]);

  return (
    <ScrollView
      {...scrollProps}
      contentContainerStyle={[styles.scrollContent, { paddingBottom: contentPaddingBottom }]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.eyebrow, { color: colors.primary }]}>
        COMPLETE STOREFRONT
      </Text>
      <Text style={[styles.heading, { color: colors.text }]}>
        All Counseling Plans
      </Text>
      <Text style={[styles.subheading, { color: colors.textMuted }]}>
        Instant enrollment via Razorpay UPI, Cards & NetBanking.
      </Text>

      {/* Search Box */}
      <View
        style={[
          styles.searchBar,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Ionicons name="search" size={18} color={colors.textSubtle} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          onFocus={handleInputFocus}
          placeholder="Search JoSAA, CSAB, IPU, MPDTE, HSTES..."
          placeholderTextColor={colors.textSubtle}
          style={[styles.searchInput, { color: colors.text }]}
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => setQuery('')}>
            <Ionicons name="close-circle" size={18} color={colors.textSubtle} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.pillsRow}
      >
        {FILTERS.map((f) => {
          const active = f === filter;
          const label = f === 'Saved' ? `Saved (${savedIds.length})` : f;
          return (
            <TouchableOpacity
              key={f}
              onPress={() => setFilter(f)}
              style={[
                styles.pill,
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
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {filtered.length === 0 ? (
        <View
          style={[
            styles.emptyBox,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Ionicons name="school-outline" size={34} color={colors.textSubtle} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            No matching counseling plans
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 4 }}>
            Try switching filters or clearing the search box.
          </Text>
        </View>
      ) : (
        filtered.map((course) => (
          <CourseCard
            key={course.id}
            course={course}
            isSaved={savedIds.includes(course.id)}
            onToggleSave={onToggleSave}
            onOpenDetail={onOpenDetail}
            onEnroll={onEnroll}
          />
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: 16,
    paddingBottom: 112,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  heading: {
    fontSize: 24,
    fontWeight: '900',
    marginTop: 2,
  },
  subheading: {
    fontSize: 13.5,
    marginTop: 4,
    marginBottom: 14,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  pillsRow: {
    gap: 8,
    paddingVertical: 14,
  },
  pill: {
    paddingHorizontal: 15,
    paddingVertical: 8.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  emptyBox: {
    padding: 28,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    marginTop: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 10,
  },
});
