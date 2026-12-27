import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { CourseCard } from '../components/CourseCard';
import { SpringPressable } from '../components/MotionComponents';
import {
  BANNER_PREDICTOR_VIBRANT,
  computeRankPredictions,
  PredictionResult,
} from '../data/content';
import { apiFetch, Course } from '../lib/api';
import { useTheme } from '../lib/theme';
import { useKeyboardScroll } from '../lib/useKeyboardScroll';

interface JosaaMatch {
  id: string;
  institute: string;
  instituteType: string;
  program: string;
  quota: string;
  openingRank: number;
  closingRank: number;
  chance: 'Safe' | 'Moderate' | 'Ambitious';
  confidence: number;
}

interface SimulatorScreenProps {
  courses: Course[];
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onOpenDetail: (course: Course) => void;
  onEnroll: (course: Course) => void;
  onOpenAgent: () => void;
}

const CATEGORIES = ['GENERAL', 'OBC-NCL', 'EWS', 'SC', 'ST'];
const DOMICILES = ['UP', 'Delhi', 'MP', 'Haryana', 'Other'];
const QUICK_RANKS = ['15000', '42000', '88000', '165000'];

function AnimatedPredictionCard({ pred }: { pred: PredictionResult }) {
  const { colors } = useTheme();
  const widthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    widthAnim.setValue(0);
    Animated.timing(widthAnim, {
      toValue: pred.confidence,
      duration: 550,
      useNativeDriver: false,
    }).start();
  }, [pred.confidence, pred.board, pred.target, widthAnim]);

  const badgeBg =
    pred.chance === 'Safe'
      ? colors.emeraldSoft
      : pred.chance === 'Moderate'
      ? colors.amberSoft
      : colors.primarySoft;
  const badgeFg =
    pred.chance === 'Safe'
      ? colors.emerald
      : pred.chance === 'Moderate'
      ? colors.amber
      : colors.primary;

  return (
    <View
      style={[
        styles.predCard,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View style={styles.predTop}>
        <Text style={[styles.predBoard, { color: colors.primary }]}>
          {pred.board}
        </Text>
        <View style={[styles.chanceBadge, { backgroundColor: badgeBg }]}>
          <Text style={{ color: badgeFg, fontSize: 11, fontWeight: '800' }}>
            {pred.chance} • {pred.confidence}%
          </Text>
        </View>
      </View>
      <Text style={[styles.predTarget, { color: colors.text }]}>
        {pred.target}
      </Text>
      <View style={[styles.barTrack, { backgroundColor: colors.cardAlt }]}>
        <Animated.View
          style={[
            styles.barFill,
            {
              width: widthAnim.interpolate({
                inputRange: [0, 100],
                outputRange: ['0%', '100%'],
              }),
              backgroundColor: badgeFg,
            },
          ]}
        />
      </View>
    </View>
  );
}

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
  const [rank, setRank] = useState('35000');
  const [category, setCategory] = useState('GENERAL');
  const [domicile, setDomicile] = useState('UP');
  const [josaaMatches, setJosaaMatches] = useState<JosaaMatch[]>([]);
  const [josaaLoading, setJosaaLoading] = useState(false);

  useEffect(() => {
    const numRank = Math.max(100, Number(rank.replace(/\D/g, '')) || 35000);
    const timer = setTimeout(async () => {
      setJosaaLoading(true);
      try {
        const params = new URLSearchParams({
          rank: String(numRank),
          examType: 'JEE_MAIN',
          category,
          homeState: domicile,
          round: '5',
          limit: '12',
        });
        const res = await apiFetch<{ results?: JosaaMatch[] }>(
          `/predictor/josaa?${params.toString()}`,
        );
        setJosaaMatches(res.results ?? []);
      } catch {
        setJosaaMatches([]);
      } finally {
        setJosaaLoading(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [rank, category, domicile]);

  const { effectiveRank, predictions } = useMemo(
    () => computeRankPredictions(rank, category, domicile),
    [rank, category, domicile],
  );

  const stepRank = (delta: number) => {
    const cur = Number(rank.replace(/\D/g, '')) || 35000;
    setRank(String(Math.max(500, cur + delta)));
  };

  const recommended = useMemo(() => courses.slice(0, 3), [courses]);

  return (
    <ScrollView
      {...scrollProps}
      contentContainerStyle={[styles.scrollContent, { paddingBottom: contentPaddingBottom }]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.eyebrow, { color: colors.primary }]}>
        INTERACTIVE RANK PREDICTOR
      </Text>
      <Text style={[styles.heading, { color: colors.text }]}>
        JEE Main Rank Simulator
      </Text>
      <Text style={[styles.subheading, { color: colors.textMuted }]}>
        Fine-tune your CRL rank, category, and home state to preview safe and dream allotments.
      </Text>

      {/* EdTech Predictor Banner Card */}
      <View style={styles.indexBannerWrap}>
        <Image source={BANNER_PREDICTOR_VIBRANT} style={styles.indexBannerBg} resizeMode="cover" />
        <LinearGradient
          colors={['rgba(4, 120, 87, 0.72)', 'rgba(6, 78, 59, 0.56)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.indexBanner}
        >
          <View>
            <Text style={styles.indexEyebrow}>EFFECTIVE COUNSELING INDEX</Text>
            <Text style={styles.indexNumber}>
              ~{effectiveRank.toLocaleString('en-IN')}
            </Text>
            <Text style={styles.indexSub}>
              {category} • Domicile: {domicile}
            </Text>
          </View>
          <View style={styles.stepBtns}>
            <TouchableOpacity onPress={() => stepRank(-5000)} style={styles.stepBtn}>
              <Text style={styles.stepBtnText}>-5K</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => stepRank(5000)} style={styles.stepBtn}>
              <Text style={styles.stepBtnText}>+5K</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </View>

      <View
        style={[
          styles.panel,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.label, { color: colors.textMuted }]}>
          Your JEE Main CRL Rank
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
            {
              color: colors.text,
              backgroundColor: colors.cardAlt,
              borderColor: colors.border,
            },
          ]}
        />

        <View style={styles.chipRow}>
          {QUICK_RANKS.map((r) => (
            <TouchableOpacity
              key={r}
              onPress={() => setRank(r)}
              style={[
                styles.smallChip,
                {
                  backgroundColor: rank === r ? colors.primarySoft : colors.cardAlt,
                  borderColor: rank === r ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 11.5,
                  fontWeight: '700',
                  color: rank === r ? colors.primary : colors.textMuted,
                }}
              >
                {Number(r).toLocaleString('en-IN')}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.label, { color: colors.textMuted, marginTop: 14 }]}>
          Category
        </Text>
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
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  color: category === c ? '#FFFFFF' : colors.textMuted,
                }}
              >
                {c}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.label, { color: colors.textMuted, marginTop: 14 }]}>
          Home State Domicile
        </Text>
        <View style={styles.chipRow}>
          {DOMICILES.map((d) => (
            <TouchableOpacity
              key={d}
              onPress={() => setDomicile(d)}
              style={[
                styles.smallChip,
                {
                  backgroundColor: domicile === d ? colors.primary : colors.cardAlt,
                  borderColor: domicile === d ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  color: domicile === d ? '#FFFFFF' : colors.textMuted,
                }}
              >
                {d}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <Text style={[styles.sectionHeading, { color: colors.text }]}>
        Projected Counseling Zones
      </Text>
      {predictions.map((pred, idx) => (
        <AnimatedPredictionCard key={idx} pred={pred} />
      ))}

      <Text style={[styles.sectionHeading, { color: colors.text, marginTop: 18 }]}>
        Live JoSAA Colleges (Round 5 Cutoffs)
      </Text>
      {josaaLoading ? (
        <ActivityIndicator color={colors.primary} style={{ marginVertical: 14 }} />
      ) : (
        josaaMatches.map((m) => (
          <View
            key={m.id}
            style={[
              styles.predCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.predTop}>
              <Text style={[styles.predBoard, { color: colors.primary }]}>
                {m.instituteType} • {m.quota}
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
                    fontSize: 11,
                    fontWeight: '800',
                  }}
                >
                  {m.chance} ({m.confidence}%)
                </Text>
              </View>
            </View>
            <Text style={[styles.predTarget, { color: colors.text }]}>
              {m.institute}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>
              {m.program}
            </Text>
            <Text style={{ color: colors.textSubtle, fontSize: 11, marginTop: 4 }}>
              OR: {m.openingRank.toLocaleString('en-IN')} • CR: {m.closingRank.toLocaleString('en-IN')}
            </Text>
          </View>
        ))
      )}

      <SpringPressable onPress={onOpenAgent} style={{ marginTop: 10 }}>
        <LinearGradient
          colors={['#2563EB', '#0891B2']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.agentBanner}
        >
          <MaterialCommunityIcons name="robot-outline" size={26} color="#FFFFFF" />
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 14.5 }}>
              Ask College Info Agent for Exact Colleges
            </Text>
            <Text style={{ color: 'rgba(255,255,255,0.88)', fontSize: 12 }}>
              Get personalized branch & round-by-round cutoff guidance instantly
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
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
    lineHeight: 19,
    marginTop: 4,
    marginBottom: 14,
  },
  indexBannerWrap: {
    borderRadius: 22,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 14,
  },
  indexBannerBg: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  indexBanner: {
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  indexEyebrow: {
    color: '#93C5FD',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  indexNumber: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
    marginTop: 2,
  },
  indexSub: {
    color: 'rgba(226, 232, 240, 0.85)',
    fontSize: 12,
    marginTop: 2,
  },
  stepBtns: {
    gap: 8,
  },
  stepBtn: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
    alignItems: 'center',
  },
  stepBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  panel: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '700',
    marginBottom: 6,
  },
  rankInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 10,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  smallChip: {
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
  },
  sectionHeading: {
    fontSize: 18,
    fontWeight: '900',
    marginTop: 18,
    marginBottom: 10,
  },
  predCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
  },
  predTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  predBoard: {
    fontSize: 12.5,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  chanceBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  predTarget: {
    fontSize: 14.5,
    fontWeight: '700',
    lineHeight: 20,
  },
  barTrack: {
    height: 7,
    borderRadius: 4,
    marginTop: 10,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  agentBanner: {
    borderRadius: 18,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
});
