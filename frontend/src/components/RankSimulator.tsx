'use client';

import { apiFetch } from '@/lib/api';
import { useStudentAuth } from '@/lib/studentAuth';
import {
  ArrowUpRight,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Lock,
  Search,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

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
  seatType: string;
  gender: string;
  round: number;
  openingRank: number;
  closingRank: number;
  chance: 'Safe' | 'Moderate' | 'Ambitious';
}

interface PredictorResponse {
  page: number;
  pageSize: number;
  totalMatches: number;
  totalPages: number;
  summary: { safeCount: number; moderateCount: number; ambitiousCount: number };
  results: CutoffMatch[];
}

interface InsightsResponse {
  insights: string;
  recommendedBoards: string[];
  suggestedCourses: Array<{
    slug: string;
    title: string;
    priceInr: number;
    originalPriceInr: number;
    badge: string | null;
  }>;
}

const COUNSELING_BOARDS: Array<{ key: CounselingBoard; label: string; rounds: number[] }> = [
  { key: 'JOSAA', label: 'JoSAA', rounds: [5, 4, 3, 2, 1] },
  { key: 'CSAB', label: 'CSAB', rounds: [2, 1] },
  { key: 'AKTU', label: 'AKTU', rounds: [1, 2, 3, 4] },
  { key: 'MPDTE', label: 'MPDTE', rounds: [3] },
  { key: 'JAC_DELHI', label: 'JAC Delhi', rounds: [1] },
  { key: 'JAC_CHD', label: 'JAC Chandigarh', rounds: [3, 2, 1] },
  { key: 'IPU', label: 'IPU', rounds: [2, 1] },
  { key: 'WBJEE', label: 'WBJEE', rounds: [2, 1] },
  { key: 'REAP', label: 'Rajasthan (REAP)', rounds: [3, 2, 1] },
  { key: 'ALL', label: 'All Boards', rounds: [1] },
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

const CATEGORIES = [
  { key: 'OPEN', label: 'General' },
  { key: 'OBC-NCL', label: 'OBC-NCL' },
  { key: 'EWS', label: 'EWS' },
  { key: 'SC', label: 'SC' },
  { key: 'ST', label: 'ST' },
];

const MAX_RANK = 2000000;

function validateRankInput(raw: string): { valid: true; value: number } | { valid: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter your rank (1 to 2,000,000).' };
  }
  if (!/^[1-9]\d*$/.test(trimmed)) {
    return {
      valid: false,
      error: 'Rank must be a positive whole number (1 or higher). Zero, negative, or decimal values are invalid.',
    };
  }
  const num = Number(trimmed);
  if (!Number.isSafeInteger(num) || num < 1 || num > MAX_RANK) {
    return {
      valid: false,
      error: `Rank must be between 1 and ${MAX_RANK.toLocaleString('en-IN')}.`,
    };
  }
  return { valid: true, value: num };
}

export function RankSimulator() {
  const { user, ready, openAuthModal } = useStudentAuth();
  const [counseling, setCounseling] = useState<CounselingBoard>('JOSAA');
  const [rank, setRank] = useState<string>('35000');
  const [category, setCategory] = useState<string>('OPEN');
  const [homeState, setHomeState] = useState<string>('Uttar Pradesh');
  const [quotaFilter, setQuotaFilter] = useState<'AUTO' | 'HS' | 'OS' | 'AI'>('AUTO');
  const [gender, setGender] = useState<'Gender-Neutral' | 'Female-only'>('Gender-Neutral');
  const [examType, setExamType] = useState<'JEE_MAIN' | 'JEE_ADV'>('JEE_MAIN');
  const [round, setRound] = useState<number>(5);
  const [chanceFilter, setChanceFilter] = useState<'ALL' | 'Safe' | 'Moderate' | 'Ambitious'>('ALL');
  const [search, setSearch] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [data, setData] = useState<PredictorResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [insightsData, setInsightsData] = useState<InsightsResponse | null>(null);
  const [insightsLoading, setInsightsLoading] = useState<boolean>(false);

  const rankValidation = validateRankInput(rank);

  useEffect(() => {
    setInsightsData(null);
  }, [counseling, rank, category, homeState, round]);

  const openPredictorGate = (mode: 'register' | 'login' = 'register') => {
    openAuthModal({
      mode,
      reason:
        'Create a free College Info account to unlock live cutoff predictions across 9 counseling boards and save your rank.',
      prefillRank: rankValidation.valid ? String(rankValidation.value) : undefined,
      prefillCounseling: counseling,
      prefillHomeState: homeState,
    });
  };

  const fetchAiInsights = async () => {
    if (!user) {
      openPredictorGate('register');
      return;
    }
    if (insightsLoading || !rankValidation.valid) return;
    setInsightsLoading(true);
    try {
      const res = await apiFetch<InsightsResponse>('/chat/insights', {
        method: 'POST',
        body: JSON.stringify({
          rank: rankValidation.value,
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

  useEffect(() => {
    setPage(1);
  }, [counseling, rank, category, homeState, quotaFilter, gender, examType, round, chanceFilter, search]);

  useEffect(() => {
    if (!ready || !user) {
      setData(null);
      setLoading(false);
      return;
    }
    if (!rankValidation.valid) {
      setData(null);
      setLoading(false);
      return;
    }
    const validRank = rankValidation.value;
    let cancelled = false;
    setData(null);
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({
          counseling,
          rank: String(validRank),
          examType: counseling === 'JOSAA' ? examType : 'JEE_MAIN',
          category,
          homeState,
          quotaFilter,
          gender,
          round: String(round),
          chanceFilter,
          search: search.trim(),
          page: String(page),
          pageSize: '10',
        });
        const res = await apiFetch<PredictorResponse>(`/predictor/cutoffs?${params.toString()}`);
        if (!cancelled) setData(res);
      } catch {
        if (!cancelled) setData(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 260);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [ready, user, counseling, rank, rankValidation.valid, rankValidation.valid ? rankValidation.value : 0, category, homeState, quotaFilter, gender, examType, round, chanceFilter, search, page]);

  const activeBoard = COUNSELING_BOARDS.find((b) => b.key === counseling) ?? COUNSELING_BOARDS[0];

  const handleCounselingChange = (next: CounselingBoard) => {
    setCounseling(next);
    const found = COUNSELING_BOARDS.find((b) => b.key === next);
    setRound(found?.rounds[0] ?? 1);
  };

  return (
    <section id="simulator" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0B1221] sm:p-7">
        {/* Clean Header + 7-Board Switcher */}
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 dark:border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-blue-600 dark:text-cyan-400">
                <Calculator className="h-3.5 w-3.5" />
                9 Counseling Boards • Live Cutoff Engine
              </span>
              <h2 className="font-display mt-0.5 text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
                College & Branch Rank Predictor
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {counseling === 'JOSAA' && (
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-white/10 dark:bg-[#060B18]">
                  {(['JEE_MAIN', 'JEE_ADV'] as const).map((et) => (
                    <button
                      key={et}
                      type="button"
                      onClick={() => setExamType(et)}
                      className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                        examType === et
                          ? 'bg-blue-600 text-white dark:bg-cyan-500 dark:text-slate-950'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {et === 'JEE_MAIN' ? 'JEE Main' : 'JEE Adv'}
                    </button>
                  ))}
                </div>
              )}
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as 'Gender-Neutral' | 'Female-only')}
                className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 outline-none dark:border-white/10 dark:bg-[#060B18] dark:text-white"
              >
                <option value="Gender-Neutral">Gender-Neutral</option>
                <option value="Female-only">Female-only</option>
              </select>
              {counseling !== 'ALL' && (
                <select
                  value={round}
                  onChange={(e) => setRound(Number(e.target.value))}
                  className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 outline-none dark:border-white/10 dark:bg-[#060B18] dark:text-white"
                >
                  {activeBoard.rounds.map((r) => (
                    <option key={r} value={r}>
                      Round {r}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {COUNSELING_BOARDS.map((b) => (
              <button
                key={b.key}
                type="button"
                onClick={() => handleCounselingChange(b.key)}
                className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-extrabold transition ${
                  counseling === b.key
                    ? 'border-blue-600 bg-blue-600 text-white shadow-sm dark:border-cyan-500 dark:bg-cyan-500 dark:text-slate-950'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-blue-300 dark:border-white/10 dark:bg-[#060B18] dark:text-slate-300'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        {/* Simplified 4-Control Input Strip */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              1. {counseling === 'WBJEE' ? 'WBJEE GMR Rank' : 'Your JEE / State Rank'}
            </label>
            <input
              type="number"
              min={1}
              max={MAX_RANK}
              step={1}
              value={rank}
              onChange={(e) => setRank(e.target.value)}
              aria-invalid={!rankValidation.valid}
              placeholder="e.g. 35000"
              className={`mt-1.5 w-full rounded-xl border bg-slate-50 px-3.5 py-2.5 text-sm font-extrabold text-slate-900 outline-none dark:bg-[#060B18] dark:text-white ${
                rankValidation.valid
                  ? 'border-slate-300 focus:border-blue-500 dark:border-white/15'
                  : 'border-rose-500 focus:border-rose-500 dark:border-rose-500'
              }`}
            />
            {!rankValidation.valid && (
              <p role="alert" className="mt-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                {rankValidation.error}
              </p>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              2. Category
            </label>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setCategory(cat.key)}
                  className={`min-h-[40px] min-w-[44px] rounded-lg border px-3 py-2 text-xs font-bold transition ${
                    category === cat.key
                      ? 'border-blue-600 bg-blue-600 text-white dark:border-cyan-500 dark:bg-cyan-500 dark:text-slate-950'
                      : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-white/15 dark:bg-[#060B18] dark:text-slate-300'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              3. Home State (All 36)
            </label>
            <select
              value={homeState}
              onChange={(e) => setHomeState(e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#060B18] dark:text-white"
            >
              {INDIAN_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              4. Quota (HS / OS)
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              {(
                [
                  { key: 'AUTO', label: 'Auto' },
                  { key: 'HS', label: 'Home (HS)' },
                  { key: 'OS', label: 'Other (OS)' },
                  { key: 'AI', label: 'All India' },
                ] as const
              ).map((q) => (
                <button
                  key={q.key}
                  type="button"
                  onClick={() => setQuotaFilter(q.key)}
                  className={`min-h-[40px] rounded-lg border px-2.5 py-2 text-xs font-bold transition ${
                    quotaFilter === q.key
                      ? 'border-blue-600 bg-blue-600 text-white dark:border-cyan-500 dark:bg-cyan-500 dark:text-slate-950'
                      : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/15 dark:bg-[#060B18] dark:text-slate-300'
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Search + Chance Pills */}
        <div className="mt-5 flex flex-col gap-3 border-t border-slate-200 pt-4 dark:border-white/10 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search college or branch (e.g. DTU, CSE)..."
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-xs font-medium text-slate-900 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-[#060B18] dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-white/10 dark:bg-[#060B18] sm:inline-flex sm:flex-wrap">
            {(
              [
                { key: 'ALL', label: loading ? 'All (…)' : `All (${data?.totalMatches ?? 0})` },
                { key: 'Safe', label: loading ? 'Safe (…)' : `Safe (${data?.summary.safeCount ?? 0})` },
                { key: 'Moderate', label: loading ? 'Moderate (…)' : `Moderate (${data?.summary.moderateCount ?? 0})` },
                { key: 'Ambitious', label: loading ? 'Dream (…)' : `Dream (${data?.summary.ambitiousCount ?? 0})` },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setChanceFilter(f.key)}
                className={`min-h-[40px] whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  chanceFilter === f.key
                    ? 'bg-blue-600 text-white dark:bg-cyan-500 dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Simplified Scannable Result Rows */}
        {!rankValidation.valid ? (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-rose-200 bg-rose-50/80 p-6 text-center text-xs font-semibold text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
          >
            {rankValidation.error}
          </div>
        ) : !user ? (
          <div className="mt-4 rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50 via-white to-cyan-50 p-6 text-center shadow-sm dark:border-cyan-500/25 dark:from-[#0E1B33] dark:via-[#0B1221] dark:to-[#091828] sm:p-8">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600/10 text-blue-600 dark:bg-cyan-500/15 dark:text-cyan-400">
              <Lock className="h-6 w-6" />
            </div>
            <h3 className="font-display mt-3 text-lg font-extrabold text-slate-900 dark:text-white">
              Create a Free Account to View Your College Matches
            </h3>
            <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Sign up in 15 seconds to unlock live Safe, Moderate &amp; Dream predictions for rank{' '}
              <strong className="text-slate-900 dark:text-white">
                {rankValidation.value.toLocaleString('en-IN')}
              </strong>{' '}
              in <strong className="text-slate-900 dark:text-white">{activeBoard.label}</strong>, plus
              free cutoff &amp; counseling alerts.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => openPredictorGate('register')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-blue-600/20 transition hover:brightness-110"
              >
                <UserPlus className="h-4 w-4" />
                Create Free Account &amp; Predict
              </button>
              <button
                type="button"
                onClick={() => openPredictorGate('login')}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
              >
                Already have an account? Sign In
              </button>
            </div>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-blue-600 dark:text-cyan-400" />
            Fetching matching colleges...
          </div>
        ) : !data || data.results.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 p-7 text-center text-xs text-slate-500 dark:border-white/15 dark:text-slate-400">
            <p>No matches for this combination. Try switching Quota to Auto or adjusting Rank/Category.</p>
            <button
              type="button"
              onClick={() => {
                setQuotaFilter('AUTO');
                setChanceFilter('ALL');
                setSearch('');
              }}
              className="mt-3 rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white dark:bg-cyan-500 dark:text-slate-950"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            <div className="mt-4 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 dark:divide-white/10 dark:border-white/10">
              {data.results.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-col justify-between gap-2 bg-white px-4 py-3.5 transition hover:bg-slate-50 dark:bg-[#0B1221] dark:hover:bg-white/[0.03] sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-blue-500/10 px-2 py-0.5 text-[10px] font-extrabold text-blue-700 dark:text-cyan-300">
                        {m.counseling.replace('_', ' ')} • {m.quota} • R{m.round}
                      </span>
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {m.institute}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                      {m.program}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                    <div className="text-left sm:text-right">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                        Close: {m.closingRank.toLocaleString('en-IN')}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Open: {m.openingRank.toLocaleString('en-IN')}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                        m.chance === 'Safe'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : m.chance === 'Moderate'
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {m.chance === 'Ambitious' ? 'Dream' : m.chance}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Page <strong className="text-slate-900 dark:text-white">{data.page}</strong> of{' '}
                <strong className="text-slate-900 dark:text-white">{data.totalPages}</strong> •{' '}
                {data.totalMatches} colleges
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={data.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex min-h-[40px] min-w-[84px] items-center justify-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 disabled:opacity-40 dark:border-white/15 dark:text-slate-200"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={data.page >= data.totalPages}
                  onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                  className="inline-flex min-h-[40px] min-w-[84px] items-center justify-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 disabled:opacity-40 dark:border-white/15 dark:text-slate-200"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}

        {/* AI College Insights Section */}
        <div className="mt-6 rounded-2xl border border-blue-500/25 bg-gradient-to-br from-blue-50/90 via-white to-cyan-50/70 p-4 dark:border-cyan-500/25 dark:from-[#0E1B33] dark:via-[#0B1221] dark:to-[#091828] sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-cyan-300">
                <Sparkles className="h-3.5 w-3.5" /> AI College Insights
              </p>
              <h3 className="mt-0.5 font-display text-base font-extrabold text-slate-900 dark:text-white">
                Smart Branch Strategy &amp; Rank-Matched Counseling
              </h3>
            </div>
            <button
              type="button"
              onClick={fetchAiInsights}
              disabled={insightsLoading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
            >
              {insightsLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" /> {insightsData ? 'Refresh AI Insights' : 'Get AI Insights'}
                </>
              )}
            </button>
          </div>

          {insightsData && (
            <div className="mt-4 space-y-3 border-t border-blue-500/15 pt-3.5 dark:border-white/10">
              {insightsData.recommendedBoards.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    Recommended Counselings:
                  </span>
                  {insightsData.recommendedBoards.map((board) => (
                    <span
                      key={board}
                      className="rounded-full bg-blue-600/10 px-2.5 py-0.5 text-[11px] font-extrabold text-blue-700 dark:bg-cyan-400/15 dark:text-cyan-300"
                    >
                      {board}
                    </span>
                  ))}
                </div>
              )}

              <div className="space-y-1.5 rounded-xl border border-slate-200/80 bg-white/80 p-3.5 text-xs leading-relaxed text-slate-700 dark:border-white/10 dark:bg-[#0B1221]/80 dark:text-slate-200">
                {insightsData.insights
                  .split('\n')
                  .filter((l) => l.trim())
                  .map((line, idx) => {
                    const clean = line.trim().replace(/^[-•*]\s+/, '');
                    const parts = clean.split(/(\*\*[^*]+\*\*)/g);
                    return (
                      <p key={idx} className="leading-relaxed">
                        {parts.map((part, pIdx) =>
                          part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
                            <strong key={pIdx} className="font-bold text-slate-950 dark:text-white">
                              {part.slice(2, -2)}
                            </strong>
                          ) : (
                            <span key={pIdx}>{part}</span>
                          ),
                        )}
                      </p>
                    );
                  })}
              </div>

              {insightsData.suggestedCourses.length > 0 && (
                <div className="grid gap-2 sm:grid-cols-2">
                  {insightsData.suggestedCourses.slice(0, 2).map((c) => (
                    <Link
                      key={c.slug}
                      href={`/courses/${c.slug}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-blue-500/25 bg-white px-3.5 py-2.5 text-xs transition hover:border-blue-500 dark:border-cyan-500/25 dark:bg-[#0E172A]"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-extrabold text-slate-900 dark:text-white">
                          {c.title}
                        </p>
                        <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                          ₹{c.priceInr} • Recommended for your rank
                        </p>
                      </div>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-blue-600 dark:text-cyan-400" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
