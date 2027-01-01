import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { CourseCard } from '../components/CourseCard';
import { SpringPressable } from '../components/MotionComponents';
import { BANNER_PREDICTOR_VIBRANT } from '../data/content';
import { apiFetch, Course, SuggestedCourse } from '../lib/api';
import { useStudentAuth } from '../lib/studentAuth';
import { useTheme } from '../lib/theme';
import { useKeyboardScroll } from '../lib/useKeyboardScroll';

interface SimulatorScreenProps {
  courses: Course[];
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onOpenDetail: (course: Course) => void;
  onEnroll: (course: Course) => void;
  onOpenAgent: () => void;
}

type CounselingBoard =
  | 'JOSAA'
  | 'CSAB'
  | 'AKTU'
  | 'MPDTE'
  | 'JAC_DELHI'
  | 'JAC_CHD'
  | 'IPU'
  | 'WBJEE'
  | 'REAP'
  | 'ALL';

interface CutoffMatch {
  id: string;
  counseling: string;
  institute: string;
  instituteType: string;
  program: string;
  quota: string;
  round: number;
  openingRank: number;
  closingRank: number;
  chance: 'Safe' | 'Moderate' | 'Ambitious';
}

interface PredictorResponse {
  page: number;
  totalPages: number;
  totalMatches: number;
  summary: { safeCount: number; moderateCount: number; ambitiousCount: number };
  results: CutoffMatch[];
}

const BOARDS: Array<{ key: CounselingBoard; label: string; rounds: number[] }> = [
  { key: 'JOSAA', label: 'JoSAA', rounds: [5, 4, 3, 2, 1] },
  { key: 'CSAB', label: 'CSAB', rounds: [2, 1] },
  { key: 'AKTU', label: 'AKTU', rounds: [1, 2, 3, 4] },
  { key: 'MPDTE', label: 'MPDTE', rounds: [3] },
  { key: 'JAC_DELHI', label: 'JAC Delhi', rounds: [1] },
  { key: 'JAC_CHD', label: 'JAC Chd', rounds: [3, 2, 1] },
  { key: 'IPU', label: 'IPU', rounds: [2, 1] },
  { key: 'WBJEE', label: 'WBJEE', rounds: [2, 1] },
  { key: 'REAP', label: 'REAP (Raj)', rounds: [3, 2, 1] },
  { key: 'ALL', label: 'All Boards', rounds: [1] },
];

const CATEGORIES = [
  { key: 'OPEN', label: 'General' },
  { key: 'OBC-NCL', label: 'OBC-NCL' },
  { key: 'EWS', label: 'EWS' },
  { key: 'SC', label: 'SC' },
  { key: 'ST', label: 'ST' },
];

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu & Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman & Nicobar',
  'Dadra & Nagar Haveli',
  'Lakshadweep',
];

export function SimulatorScreen({
  courses,
  savedIds,
  onToggleSave,
  onOpenDetail,
  onEnroll,
  onOpenAgent,
}: SimulatorScreenProps) {
  const { colors } = useTheme();
  const { user, ready, openAuthModal } = useStudentAuth();
  const { contentPaddingBottom, scrollProps, handleInputFocus } =
    useKeyboardScroll(112);

  const [counseling, setCounseling] = useState<CounselingBoard>('JOSAA');
  const [rank, setRank] = useState('35000');
  const [category, setCategory] = useState('OPEN');
  const [homeState, setHomeState] = useState('Uttar Pradesh');
  const [quotaFilter, setQuotaFilter] = useState<'AUTO' | 'HS' | 'OS' | 'AI'>('AUTO');
  const [gender, setGender] = useState<'Gender-Neutral' | 'Female-only'>('Gender-Neutral');
  const [examType, setExamType] = useState<'JEE_MAIN' | 'JEE_ADV'>('JEE_MAIN');
  const [round, setRound] = useState(5);
  const [chanceFilter, setChanceFilter] = useState<'ALL' | 'Safe' | 'Moderate' | 'Ambitious'>('ALL');
  const [search, setSearch] = useState('');
  const [stateModalOpen, setStateModalOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PredictorResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [insightsData, setInsightsData] = useState<{
    insights: string;
    recommendedBoards: string[];
    suggestedCourses: SuggestedCourse[];
  } | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(false);

  useEffect(() => {
    setInsightsData(null);
  }, [counseling, rank, category, homeState, round]);

  const openPredictorGate = (mode: 'register' | 'login' = 'register') => {
    const cleanRank = rank.replace(/\D/g, '');
    openAuthModal({
      mode,
      reason:
        'Create a free account to unlock live 9-board cutoff predictions and save your rank.',
      prefillRank: cleanRank || undefined,
      prefillCounseling: counseling,
      prefillHomeState: homeState,
    });
  };

  const fetchAiInsights = async () => {
    if (!user) {
      openPredictorGate('register');
      return;
    }
    if (insightsLoading) return;
    const numericRank = Math.max(100, Number(rank.replace(/\D/g, '')) || 35000);
    setInsightsLoading(true);
    try {
      const res = await apiFetch<{
        insights: string;
        recommendedBoards: string[];
        suggestedCourses: SuggestedCourse[];
      }>('/chat/insights', {
        method: 'POST',
        body: JSON.stringify({
          rank: numericRank,
          category,
          homeState,
          counseling,
          round,
        }),
      });
      setInsightsData(res);
    } catch {
      setInsightsData(null);
    } finally {
      setInsightsLoading(false);
    }
  };

  const activeBoard = BOARDS.find((b) => b.key === counseling) ?? BOARDS[0];

  const handleSelectBoard = (next: CounselingBoard) => {
    setCounseling(next);
    const found = BOARDS.find((b) => b.key === next);
    setRound(found?.rounds[0] ?? 1);
  };

  useEffect(() => {
    setPage(1);
  }, [counseling, rank, category, homeState, quotaFilter, gender, examType, round, chanceFilter, search]);

  const fetchPredictions = useCallback(async () => {
    if (!ready || !user) {
      setData(null);
      setLoading(false);
      return;
    }
    const numRank = Math.max(100, Number(rank.replace(/\D/g, '')) || 35000);
    setLoading(true);
    setFetchError('');
    try {
      const params = new URLSearchParams({
        counseling,
        rank: String(numRank),
        examType: counseling === 'JOSAA' ? examType : 'JEE_MAIN',
        category,
        homeState,
        quotaFilter,
        gender,
        round: String(round),
        chanceFilter,
        search: search.trim(),
        page: String(page),
        pageSize: '8',
      });
      const res = await apiFetch<PredictorResponse>(
        `/predictor/cutoffs?${params.toString()}`,
        { timeoutMs: 30000 },
      );
      setData(res);
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : 'Unable to reach server');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [counseling, rank, examType, category, homeState, quotaFilter, gender, round, chanceFilter, search, page]);

  useEffect(() => {
    if (!ready || !user) {
      setData(null);
      setLoading(false);
      return;
    }
    const timer = setTimeout(() => {
      fetchPredictions();
    }, 280);
    return () => clearTimeout(timer);
  }, [fetchPredictions, ready, user]);

  const recommended = useMemo(() => courses.slice(0, 3), [courses]);

  return (
    <>
      <ScrollView
        {...scrollProps}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: contentPaddingBottom }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.eyebrow, { color: colors.primary }]}>
          9 COUNSELING BOARDS • LIVE CUTOFFS
        </Text>
        <Text style={[styles.heading, { color: colors.text }]}>
          College Rank Predictor
        </Text>

        {/* Compact Banner */}
        <View style={styles.indexBannerWrap}>
          <Image source={BANNER_PREDICTOR_VIBRANT} style={styles.indexBannerBg} resizeMode="cover" />
          <LinearGradient
            colors={['rgba(4, 120, 87, 0.78)', 'rgba(6, 78, 59, 0.62)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.indexBanner}
          >
            <Text style={styles.indexEyebrow}>
              {counseling.replace('_', ' ')} • {counseling === 'ALL' ? 'ALL ROUNDS' : `ROUND ${round}`}
            </Text>
            <Text style={styles.indexNumber}>
              Rank {Number(rank.replace(/\D/g, '') || 35000).toLocaleString('en-IN')}
            </Text>
            <Text style={styles.indexSub}>
              {category === 'OPEN' ? 'General' : category} • {homeState} • {gender}
            </Text>
          </LinearGradient>
        </View>

        {/* Structured Controls */}
        <View style={[styles.panel, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textMuted }]}>1. Counseling Board</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
            {BOARDS.map((b) => (
              <TouchableOpacity
                key={b.key}
                onPress={() => handleSelectBoard(b.key)}
                style={[
                  styles.smallChip,
                  {
                    backgroundColor: counseling === b.key ? colors.primary : colors.cardAlt,
                    borderColor: counseling === b.key ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: counseling === b.key ? '#FFFFFF' : colors.textMuted }}>
                  {b.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={[styles.label, { color: colors.textMuted, marginTop: 12 }]}>
            2. {counseling === 'WBJEE' ? 'WBJEE GMR Rank' : 'Your JEE / State Rank'}
          </Text>
          <TextInput
            value={rank}
            onChangeText={setRank}
            onFocus={handleInputFocus}
            keyboardType="number-pad"
            placeholder="e.g. 35000"
            placeholderTextColor={colors.textSubtle}
            style={[
              styles.rankInput,
              { color: colors.text, backgroundColor: colors.cardAlt, borderColor: colors.border },
            ]}
          />

          {/* Exam / Gender / Round */}
          <View style={[styles.chipRow, { marginTop: 10 }]}>
            {counseling === 'JOSAA' &&
              (['JEE_MAIN', 'JEE_ADV'] as const).map((et) => (
                <TouchableOpacity
                  key={et}
                  onPress={() => setExamType(et)}
                  style={[
                    styles.smallChip,
                    {
                      backgroundColor: examType === et ? colors.primarySoft : colors.cardAlt,
                      borderColor: examType === et ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 11, fontWeight: '800', color: examType === et ? colors.primary : colors.textMuted }}>
                    {et === 'JEE_MAIN' ? 'JEE Main' : 'JEE Adv (IIT)'}
                  </Text>
                </TouchableOpacity>
              ))}

            <TouchableOpacity
              onPress={() => setGender((g) => (g === 'Gender-Neutral' ? 'Female-only' : 'Gender-Neutral'))}
              style={[styles.smallChip, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}
            >
              <Text style={{ fontSize: 11, fontWeight: '700', color: colors.text }}>
                Pool: {gender === 'Gender-Neutral' ? 'Neutral' : 'Female'}
              </Text>
            </TouchableOpacity>

            {counseling !== 'ALL' && activeBoard.rounds.length > 1 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {activeBoard.rounds.map((r) => (
                  <TouchableOpacity
                    key={r}
                    onPress={() => setRound(r)}
                    style={[
                      styles.smallChip,
                      {
                        backgroundColor: round === r ? colors.primary : colors.cardAlt,
                        borderColor: round === r ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '800', color: round === r ? '#FFFFFF' : colors.textMuted }}>
                      R{r}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>

          <Text style={[styles.label, { color: colors.textMuted, marginTop: 12 }]}>3. Category</Text>
          <View style={styles.chipRow}>
            {CATEGORIES.map((c) => (
              <TouchableOpacity
                key={c.key}
                onPress={() => setCategory(c.key)}
                style={[
                  styles.smallChip,
                  {
                    backgroundColor: category === c.key ? colors.primary : colors.cardAlt,
                    borderColor: category === c.key ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: category === c.key ? '#FFFFFF' : colors.textMuted }}>
                  {c.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.label, { color: colors.textMuted, marginTop: 12 }]}>
            4. Home State &amp; Quota
          </Text>
          <TouchableOpacity
            onPress={() => setStateModalOpen(true)}
            style={[styles.statePickerBtn, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}
          >
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 13 }}>{homeState}</Text>
            <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={[styles.chipRow, { marginTop: 8 }]}>
            {(
              [
                { key: 'AUTO', label: 'Auto' },
                { key: 'HS', label: 'Home (HS)' },
                { key: 'OS', label: 'Other (OS)' },
                { key: 'AI', label: 'All India' },
              ] as const
            ).map((q) => (
              <TouchableOpacity
                key={q.key}
                onPress={() => setQuotaFilter(q.key)}
                style={[
                  styles.smallChip,
                  {
                    backgroundColor: quotaFilter === q.key ? colors.primarySoft : colors.cardAlt,
                    borderColor: quotaFilter === q.key ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: quotaFilter === q.key ? colors.primary : colors.textMuted }}>
                  {q.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Search & Chance Filter */}
        <View style={styles.resultsHead}>
          <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="search" size={16} color={colors.textSubtle} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              onFocus={handleInputFocus}
              placeholder="Search college or branch..."
              placeholderTextColor={colors.textSubtle}
              style={{ flex: 1, color: colors.text, fontSize: 13, paddingVertical: 0 }}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')}>
                <Ionicons name="close-circle" size={16} color={colors.textSubtle} />
              </TouchableOpacity>
            )}
          </View>

          <Text style={[styles.sectionHeading, { color: colors.text }]}>
            Colleges ({data?.totalMatches ?? 0})
          </Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {(
              [
                { key: 'ALL', label: `All (${data?.totalMatches ?? 0})` },
                { key: 'Safe', label: `Safe (${data?.summary?.safeCount ?? 0})` },
                { key: 'Moderate', label: `Moderate (${data?.summary?.moderateCount ?? 0})` },
                { key: 'Ambitious', label: `Dream (${data?.summary?.ambitiousCount ?? 0})` },
              ] as const
            ).map((cf) => (
              <TouchableOpacity
                key={cf.key}
                onPress={() => setChanceFilter(cf.key)}
                style={[
                  styles.smallChip,
                  {
                    backgroundColor: chanceFilter === cf.key ? colors.primary : colors.card,
                    borderColor: chanceFilter === cf.key ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: chanceFilter === cf.key ? '#FFFFFF' : colors.textMuted }}>
                  {cf.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {!user ? (
          <View
            style={[
              styles.predCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.primary,
                alignItems: 'center',
                padding: 20,
              },
            ]}
          >
            <Ionicons name="lock-closed" size={28} color={colors.primary} />
            <Text
              style={{
                color: colors.text,
                fontSize: 15,
                fontWeight: '900',
                marginTop: 10,
                textAlign: 'center',
              }}
            >
              Create a Free Account to View Matches
            </Text>
            <Text
              style={{
                color: colors.textMuted,
                fontSize: 12.5,
                marginTop: 6,
                textAlign: 'center',
                lineHeight: 18,
              }}
            >
              Sign up in 15 seconds to unlock live Safe, Moderate &amp; Dream predictions and free
              counseling alerts.
            </Text>
            <TouchableOpacity
              onPress={() => openPredictorGate('register')}
              style={[
                styles.resetBtn,
                { backgroundColor: colors.primary, width: '100%', alignItems: 'center', paddingVertical: 12 },
              ]}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' }}>
                Create Free Account &amp; Predict
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => openPredictorGate('login')}
              style={{ marginTop: 12, paddingVertical: 4 }}
            >
              <Text style={{ color: colors.primary, fontSize: 12.5, fontWeight: '700' }}>
                Already have an account? Sign In
              </Text>
            </TouchableOpacity>
          </View>
        ) : loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginVertical: 20 }} />
        ) : fetchError ? (
          <TouchableOpacity
            onPress={fetchPredictions}
            style={[styles.predCard, { backgroundColor: colors.card, borderColor: colors.rose, alignItems: 'center', padding: 16 }]}
          >
            <Text style={{ color: colors.rose, fontSize: 12.5, fontWeight: '700' }}>
              {fetchError} — Tap to retry
            </Text>
          </TouchableOpacity>
        ) : !data || data.results.length === 0 ? (
          <View style={[styles.predCard, { backgroundColor: colors.card, borderColor: colors.border, alignItems: 'center', padding: 16 }]}>
            <Text style={{ color: colors.textMuted, fontSize: 12.5, textAlign: 'center' }}>
              No matches for these filters. Try Auto quota or adjusting Rank/Category.
            </Text>
            <TouchableOpacity
              onPress={() => {
                setQuotaFilter('AUTO');
                setChanceFilter('ALL');
                setSearch('');
              }}
              style={[styles.resetBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>Reset Filters</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {data.results.map((m) => (
              <View
                key={m.id}
                style={[styles.predCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={styles.predTop}>
                  <Text style={[styles.predBoard, { color: colors.primary }]}>
                    {m.counseling.replace('_', ' ')} • {m.quota} • R{m.round}
                  </Text>
                  <View
                    style={[
                      styles.chanceBadge,
                      {
                        backgroundColor:
                          m.chance === 'Safe'
                            ? colors.emeraldSoft
                            : m.chance === 'Moderate'
                            ? colors.amberSoft
                            : colors.primarySoft,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color:
                          m.chance === 'Safe'
                            ? colors.emerald
                            : m.chance === 'Moderate'
                            ? colors.amber
                            : colors.primary,
                        fontSize: 10.5,
                        fontWeight: '800',
                      }}
                    >
                      {m.chance === 'Ambitious' ? 'Dream' : m.chance}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.predTarget, { color: colors.text }]}>{m.institute}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>{m.program}</Text>
                <Text style={{ color: colors.textSubtle, fontSize: 11.5, marginTop: 5, fontWeight: '700' }}>
                  Close: {m.closingRank.toLocaleString('en-IN')} • Open: {m.openingRank.toLocaleString('en-IN')}
                </Text>
              </View>
            ))}

            <View style={[styles.pageRow, { borderColor: colors.border }]}>
              <TouchableOpacity
                disabled={data.page <= 1}
                onPress={() => setPage((p) => Math.max(1, p - 1))}
                style={[styles.pageBtn, { borderColor: colors.border, opacity: data.page <= 1 ? 0.4 : 1 }]}
              >
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 12 }}>← Prev</Text>
              </TouchableOpacity>
              <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '700' }}>
                Page {data.page} / {data.totalPages}
              </Text>
              <TouchableOpacity
                disabled={data.page >= data.totalPages}
                onPress={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                style={[styles.pageBtn, { borderColor: colors.border, opacity: data.page >= data.totalPages ? 0.4 : 1 }]}
              >
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 12 }}>Next →</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* AI College Insights Card */}
        <View style={[styles.insightsCard, { backgroundColor: colors.card, borderColor: colors.primarySoft }]}>
          <View style={styles.insightsHead}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.primary, fontSize: 10.5, fontWeight: '800', letterSpacing: 0.6 }}>
                ✨ AI COLLEGE INSIGHTS
              </Text>
              <Text style={{ color: colors.text, fontSize: 15, fontWeight: '900', marginTop: 2 }}>
                Smart Strategy &amp; Rank-Matched Counseling
              </Text>
            </View>
            <TouchableOpacity
              onPress={fetchAiInsights}
              disabled={insightsLoading}
              style={[styles.insightsBtn, { backgroundColor: colors.primary }]}
            >
              {insightsLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={{ color: '#FFFFFF', fontSize: 11.5, fontWeight: '800' }}>
                  {insightsData ? 'Refresh' : 'Get Insights'}
                </Text>
              )}
            </TouchableOpacity>
          </View>

          {insightsData && (
            <View style={{ marginTop: 12, gap: 10 }}>
              {insightsData.recommendedBoards.length > 0 && (
                <View style={styles.chipRow}>
                  {insightsData.recommendedBoards.map((board) => (
                    <View key={board} style={[styles.boardChip, { backgroundColor: colors.primarySoft }]}>
                      <Text style={{ color: colors.primary, fontSize: 10.5, fontWeight: '800' }}>
                        {board}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
              <View style={[styles.insightsBodyBox, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}>
                {insightsData.insights
                  .split('\n')
                  .filter((l) => l.trim())
                  .map((line, idx) => {
                    const clean = line.trim().replace(/^[-•*]\s+/, '');
                    const parts = clean.split(/(\*\*[^*]+\*\*)/g);
                    return (
                      <Text key={idx} style={{ color: colors.text, fontSize: 12.5, lineHeight: 19 }}>
                        {parts.map((part, pIdx) =>
                          part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
                            <Text key={pIdx} style={{ fontWeight: '800', color: colors.text }}>
                              {part.slice(2, -2)}
                            </Text>
                          ) : (
                            <Text key={pIdx}>{part}</Text>
                          ),
                        )}
                      </Text>
                    );
                  })}
              </View>
              {insightsData.suggestedCourses.slice(0, 2).map((sc) => {
                const matchedCourse = courses.find((c) => c.slug === sc.slug);
                return (
                  <TouchableOpacity
                    key={sc.slug}
                    onPress={() => matchedCourse && onEnroll(matchedCourse)}
                    style={[styles.insightPlanRow, { backgroundColor: colors.cardAlt, borderColor: colors.primarySoft }]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontSize: 13, fontWeight: '800' }} numberOfLines={1}>
                        {sc.title}
                      </Text>
                      <Text style={{ color: colors.emerald, fontSize: 11.5, fontWeight: '800' }}>
                        ₹{sc.priceInr} • Recommended for your rank
                      </Text>
                    </View>
                    <Ionicons name="arrow-forward-circle" size={20} color={colors.primary} />
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        <SpringPressable onPress={onOpenAgent} style={{ marginTop: 14 }}>
          <LinearGradient
            colors={['#2563EB', '#0891B2']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.agentBanner}
          >
            <MaterialCommunityIcons name="robot-outline" size={24} color="#FFFFFF" />
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 14 }}>
                Ask College Info Agent
              </Text>
              <Text style={{ color: 'rgba(255,255,255,0.88)', fontSize: 11.5 }}>
                Get branch &amp; choice-filling guidance for your rank
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
          </LinearGradient>
        </SpringPressable>

        {recommended.length > 0 && (
          <>
            <Text style={[styles.sectionHeading, { color: colors.text, marginTop: 22 }]}>
              Recommended Counseling Passes
            </Text>
            {recommended.map((c) => (
              <CourseCard
                key={c.id}
                course={c}
                isSaved={savedIds.includes(c.id)}
                onToggleSave={onToggleSave}
                onOpenDetail={onOpenDetail}
                onEnroll={onEnroll}
              />
            ))}
          </>
        )}
      </ScrollView>

      <Modal visible={stateModalOpen} animationType="slide" transparent onRequestClose={() => setStateModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card }]}>
            <View style={[styles.modalHead, { borderBottomColor: colors.border }]}>
              <Text style={{ color: colors.text, fontWeight: '900', fontSize: 16 }}>
                Select Home State
              </Text>
              <TouchableOpacity onPress={() => setStateModalOpen(false)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={{ padding: 14 }}>
              {INDIAN_STATES.map((st) => (
                <TouchableOpacity
                  key={st}
                  onPress={() => {
                    setHomeState(st);
                    setStateModalOpen(false);
                  }}
                  style={[
                    styles.stateItem,
                    {
                      backgroundColor: homeState === st ? colors.primarySoft : 'transparent',
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: homeState === st ? colors.primary : colors.text,
                      fontWeight: homeState === st ? '800' : '600',
                      fontSize: 14,
                    }}
                  >
                    {st}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: 16, paddingBottom: 112 },
  eyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 0.9 },
  heading: { fontSize: 23, fontWeight: '900', marginTop: 2, marginBottom: 12 },
  indexBannerWrap: { borderRadius: 20, overflow: 'hidden', position: 'relative' },
  indexBannerBg: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  indexBanner: { padding: 16 },
  indexEyebrow: { color: '#A7F3D0', fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  indexNumber: { color: '#FFFFFF', fontSize: 24, fontWeight: '900', marginTop: 2 },
  indexSub: { color: 'rgba(241,245,249,0.9)', fontSize: 12, marginTop: 2 },
  panel: { marginTop: 14, borderWidth: 1, borderRadius: 20, padding: 14 },
  label: { fontSize: 12, fontWeight: '800', marginBottom: 6 },
  rankInput: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 10, fontSize: 17, fontWeight: '800' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  smallChip: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 6.5 },
  statePickerBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 11 },
  resultsHead: { marginTop: 18, marginBottom: 10, gap: 10 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 },
  sectionHeading: { fontSize: 17, fontWeight: '900' },
  predCard: { borderWidth: 1, borderRadius: 16, padding: 14, marginBottom: 10 },
  predTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  predBoard: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  chanceBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  predTarget: { fontSize: 14, fontWeight: '800', marginTop: 5 },
  resetBtn: { marginTop: 10, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  pageRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10, marginTop: 4, borderTopWidth: 1 },
  pageBtn: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 7 },
  insightsCard: { marginTop: 16, borderWidth: 1.5, borderRadius: 18, padding: 14 },
  insightsHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  insightsBtn: { borderRadius: 11, paddingHorizontal: 12, paddingVertical: 8 },
  boardChip: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  insightsBodyBox: { borderWidth: 1, borderRadius: 12, padding: 11, gap: 6 },
  insightPlanRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, padding: 10 },
  agentBanner: { borderRadius: 18, padding: 15, flexDirection: 'row', alignItems: 'center', gap: 12 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(2,6,23,0.68)', justifyContent: 'flex-end' },
  modalSheet: { height: '72%', borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1 },
  stateItem: { paddingVertical: 12, paddingHorizontal: 12, borderRadius: 10, borderBottomWidth: 0.5 },
});
