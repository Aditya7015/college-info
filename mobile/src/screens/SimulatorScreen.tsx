import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useState } from 'react';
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
import { apiFetch, Course } from '../lib/api';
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
  | 'REAP';

interface CutoffMatch {
  id: string;
  counseling: string;
  institute: string;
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
  results: CutoffMatch[];
}

const BOARDS: Array<{ key: CounselingBoard; label: string }> = [
  { key: 'JOSAA', label: 'JoSAA' },
  { key: 'CSAB', label: 'CSAB' },
  { key: 'AKTU', label: 'AKTU' },
  { key: 'MPDTE', label: 'MPDTE' },
  { key: 'JAC_DELHI', label: 'JAC Delhi' },
  { key: 'JAC_CHD', label: 'JAC Chd' },
  { key: 'IPU', label: 'IPU' },
  { key: 'WBJEE', label: 'WBJEE' },
  { key: 'REAP', label: 'REAP (Raj)' },
];

const CATEGORIES = ['OPEN', 'OBC-NCL', 'EWS', 'SC', 'ST'];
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
  const { contentPaddingBottom, scrollProps, handleInputFocus } =
    useKeyboardScroll(112);
  const [counseling, setCounseling] = useState<CounselingBoard>('JOSAA');
  const [rank, setRank] = useState('35000');
  const [category, setCategory] = useState('OPEN');
  const [homeState, setHomeState] = useState('Uttar Pradesh');
  const [quotaFilter, setQuotaFilter] = useState<'AUTO' | 'HS' | 'OS'>('AUTO');
  const [chanceFilter, setChanceFilter] = useState<'ALL' | 'Safe' | 'Moderate' | 'Ambitious'>('ALL');
  const [stateModalOpen, setStateModalOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PredictorResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [counseling, rank, category, homeState, quotaFilter, chanceFilter]);

  useEffect(() => {
    const numRank = Math.max(100, Number(rank.replace(/\D/g, '')) || 35000);
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          counseling,
          rank: String(numRank),
          examType: 'JEE_MAIN',
          category,
          homeState,
          quotaFilter,
          chanceFilter,
          page: String(page),
          pageSize: '8',
        });
        const res = await apiFetch<PredictorResponse>(
          `/predictor/cutoffs?${params.toString()}`,
        );
        setData(res);
      } catch {
        setData(null);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [counseling, rank, category, homeState, quotaFilter, chanceFilter, page]);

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

        <View style={styles.indexBannerWrap}>
          <Image source={BANNER_PREDICTOR_VIBRANT} style={styles.indexBannerBg} resizeMode="cover" />
          <LinearGradient
            colors={['rgba(4, 120, 87, 0.72)', 'rgba(6, 78, 59, 0.56)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.indexBanner}
          >
            <Text style={styles.indexEyebrow}>{counseling.replace('_', ' ')} CUTOFF ENGINE</Text>
            <Text style={styles.indexNumber}>
              Rank {Number(rank.replace(/\D/g, '') || 35000).toLocaleString('en-IN')}
            </Text>
            <Text style={styles.indexSub}>
              {category} • {homeState}
            </Text>
          </LinearGradient>
        </View>

        <View style={[styles.panel, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textMuted }]}>Counseling Board</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
            {BOARDS.map((b) => (
              <TouchableOpacity
                key={b.key}
                onPress={() => setCounseling(b.key)}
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
            {counseling === 'WBJEE' ? 'WBJEE GMR Rank' : 'Your Rank'}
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

          <Text style={[styles.label, { color: colors.textMuted, marginTop: 12 }]}>Category</Text>
          <View style={styles.chipRow}>
            {CATEGORIES.map((c) => (
              <TouchableOpacity
                key={c}
                onPress={() => setCategory(c)}
                style={[
                  styles.smallChip,
                  {
                    backgroundColor: category === c ? colors.primary : colors.cardAlt,
                    borderColor: category === c ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: category === c ? '#FFFFFF' : colors.textMuted }}>
                  {c}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.label, { color: colors.textMuted, marginTop: 12 }]}>
            Home State & Quota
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

        <View style={styles.resultsHead}>
          <Text style={[styles.sectionHeading, { color: colors.text }]}>
            Colleges ({data?.totalMatches ?? 0})
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {(['ALL', 'Safe', 'Moderate', 'Ambitious'] as const).map((cf) => (
              <TouchableOpacity
                key={cf}
                onPress={() => setChanceFilter(cf)}
                style={[
                  styles.smallChip,
                  {
                    backgroundColor: chanceFilter === cf ? colors.primary : colors.card,
                    borderColor: chanceFilter === cf ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: chanceFilter === cf ? '#FFFFFF' : colors.textMuted }}>
                  {cf === 'Ambitious' ? 'Dream' : cf}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginVertical: 18 }} />
        ) : !data || data.results.length === 0 ? (
          <View style={[styles.predCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={{ color: colors.textMuted, fontSize: 12.5 }}>
              No matches for these filters. Try Auto quota or adjusting Rank/Category.
            </Text>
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
                Get branch & choice-filling guidance for your rank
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
  resultsHead: { marginTop: 18, marginBottom: 10, gap: 8 },
  sectionHeading: { fontSize: 17, fontWeight: '900', marginBottom: 6 },
  predCard: { borderWidth: 1, borderRadius: 16, padding: 13, marginBottom: 10 },
  predTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  predBoard: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  chanceBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  predTarget: { fontSize: 14, fontWeight: '800', marginTop: 5 },
  pageRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10, marginTop: 4, borderTopWidth: 1 },
  pageBtn: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 7 },
  agentBanner: { borderRadius: 18, padding: 15, flexDirection: 'row', alignItems: 'center', gap: 12 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(2,6,23,0.68)', justifyContent: 'flex-end' },
  modalSheet: { height: '72%', borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1 },
  stateItem: { paddingVertical: 12, paddingHorizontal: 12, borderRadius: 10, borderBottomWidth: 0.5 },
});
