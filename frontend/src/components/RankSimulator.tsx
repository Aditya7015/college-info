'use client';

import { apiFetch } from '@/lib/api';
import {
  Calculator,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Search,
} from 'lucide-react';
import { useEffect, useState } from 'react';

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
  confidence: number;
}

interface PredictorResponse {
  page: number;
  pageSize: number;
  totalMatches: number;
  totalPages: number;
  summary: { safeCount: number; moderateCount: number; ambitiousCount: number };
  results: CutoffMatch[];
}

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
  { key: 'OPEN', label: 'General (OPEN)' },
  { key: 'OBC-NCL', label: 'OBC-NCL' },
  { key: 'EWS', label: 'EWS' },
  { key: 'SC', label: 'SC' },
  { key: 'ST', label: 'ST' },
];

export function RankSimulator() {
  const [counseling, setCounseling] = useState<'JOSAA' | 'CSAB' | 'AKTU' | 'ALL'>('JOSAA');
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

  useEffect(() => {
    setPage(1);
  }, [counseling, rank, category, homeState, quotaFilter, gender, examType, round, chanceFilter, search]);

  useEffect(() => {
    const numRank = Math.max(100, Number(rank.replace(/\D/g, '')) || 35000);
    const timer = setTimeout(async () => {
      setLoading(true);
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
          pageSize: '12',
        });
        const res = await apiFetch<PredictorResponse>(`/predictor/cutoffs?${params.toString()}`);
        setData(res);
      } catch {
        setData(null);
      } finally {
        setLoading(false);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [counseling, rank, category, homeState, quotaFilter, gender, examType, round, chanceFilter, search, page]);

  const roundOptions =
    counseling === 'CSAB' ? [2, 1] : counseling === 'AKTU' ? [4, 3, 2, 1] : [5, 4, 3, 2, 1];

  const handleCounselingChange = (next: 'JOSAA' | 'CSAB' | 'AKTU' | 'ALL') => {
    setCounseling(next);
    setRound(next === 'CSAB' ? 2 : next === 'AKTU' ? 4 : 5);
  };

  return (
    <section id="simulator" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0B1221] sm:p-8">
        {/* Header & Counseling Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-white/10">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-blue-600 dark:text-cyan-400">
              <Calculator className="h-4 w-4" />
              Official 2024 Cutoffs • JoSAA, CSAB & AKTU
            </span>
            <h2 className="font-display mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
              College & Branch Rank Predictor
            </h2>
          </div>

          <div className="inline-flex flex-wrap rounded-2xl border border-slate-200 bg-slate-50 p-1 dark:border-white/10 dark:bg-[#060B18]">
            {(
              [
                { key: 'JOSAA', label: 'JoSAA' },
                { key: 'CSAB', label: 'CSAB Special' },
                { key: 'AKTU', label: 'AKTU (UPTAC)' },
                { key: 'ALL', label: 'All Combined' },
              ] as const
            ).map((b) => (
              <button
                key={b.key}
                type="button"
                onClick={() => handleCounselingChange(b.key)}
                className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                  counseling === b.key
                    ? 'bg-blue-600 text-white shadow-sm dark:bg-cyan-500 dark:text-slate-950'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        {/* Clean Structured Filter Grid */}
        <div className="mt-6 grid gap-5 lg:grid-cols-12">
          {/* Column 1: Rank, Exam & Round */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/[0.02] lg:col-span-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Your Rank (CRL / Category Rank)
              </label>
              <input
                type="number"
                min={1}
                max={1500000}
                value={rank}
                onChange={(e) => setRank(e.target.value)}
                placeholder="e.g. 35000"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base font-bold text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#060B18] dark:text-white dark:focus:border-cyan-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Gender Pool
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'Gender-Neutral' | 'Female-only')}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 outline-none dark:border-white/15 dark:bg-[#060B18] dark:text-white"
                >
                  <option value="Gender-Neutral">Gender-Neutral</option>
                  <option value="Female-only">Female-only</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Round
                </label>
                <select
                  value={round}
                  onChange={(e) => setRound(Number(e.target.value))}
                  disabled={counseling === 'ALL'}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 outline-none disabled:opacity-50 dark:border-white/15 dark:bg-[#060B18] dark:text-white"
                >
                  {roundOptions.map((r) => (
                    <option key={r} value={r}>
                      Round {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {counseling === 'JOSAA' && (
              <div className="flex gap-2">
                {(['JEE_MAIN', 'JEE_ADV'] as const).map((et) => (
                  <button
                    key={et}
                    type="button"
                    onClick={() => setExamType(et)}
                    className={`flex-1 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      examType === et
                        ? 'border-blue-600 bg-blue-600 text-white dark:border-cyan-500 dark:bg-cyan-500 dark:text-slate-950'
                        : 'border-slate-200 bg-white text-slate-600 dark:border-white/15 dark:bg-[#060B18] dark:text-slate-300'
                    }`}
                  >
                    {et === 'JEE_MAIN' ? 'JEE Main (NIT/IIIT)' : 'JEE Adv (IITs)'}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Column 2: Category Section */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/[0.02] lg:col-span-4">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Select Category
            </label>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setCategory(cat.key)}
                  className={`rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition ${
                    category === cat.key
                      ? 'border-blue-600 bg-blue-600 text-white shadow-sm dark:border-cyan-500 dark:bg-cyan-500 dark:text-slate-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 dark:border-white/15 dark:bg-[#060B18] dark:text-slate-200'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Column 3: Home State (All 36 States/UTs) & Quota Filter */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/[0.02] lg:col-span-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Home State (All India States & UTs)
              </label>
              <select
                value={homeState}
                onChange={(e) => setHomeState(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#060B18] dark:text-white"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Quota View (Home State vs Other State)
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {(
                  [
                    { key: 'AUTO', label: 'Auto (HS + OS + AI)' },
                    { key: 'HS', label: 'Home State (HS)' },
                    { key: 'OS', label: 'Other State (OS)' },
                    { key: 'AI', label: 'All India (AI)' },
                  ] as const
                ).map((q) => (
                  <button
                    key={q.key}
                    type="button"
                    onClick={() => setQuotaFilter(q.key)}
                    className={`rounded-xl border px-2.5 py-2 text-[11px] font-bold transition ${
                      quotaFilter === q.key
                        ? 'border-blue-600 bg-blue-600 text-white dark:border-cyan-500 dark:bg-cyan-500 dark:text-slate-950'
                        : 'border-slate-200 bg-white text-slate-600 dark:border-white/15 dark:bg-[#060B18] dark:text-slate-300'
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Results Toolbar: Search + Chance Filter + Summary */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 dark:border-white/10">
          <div className="relative min-w-[230px] flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by college or branch (e.g. Computer Science, NIT, Lucknow)..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-xs font-medium text-slate-900 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-[#060B18] dark:text-white"
            />
          </div>

          <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-white/10 dark:bg-[#060B18]">
            {(
              [
                { key: 'ALL', label: `All (${data?.totalMatches ?? 0})` },
                { key: 'Safe', label: `Safe (${data?.summary.safeCount ?? 0})` },
                { key: 'Moderate', label: `Moderate (${data?.summary.moderateCount ?? 0})` },
                { key: 'Ambitious', label: `Dream (${data?.summary.ambitiousCount ?? 0})` },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setChanceFilter(f.key)}
                className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${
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

        {/* Simplified, Scannable Results List */}
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin text-blue-600 dark:text-cyan-400" />
            Matching cutoffs...
          </div>
        ) : !data || data.results.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500 dark:border-white/15 dark:text-slate-400">
            No matching colleges found for these filters. Try switching Quota to Auto, changing Category, or adjusting Rank.
          </div>
        ) : (
          <>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {data.results.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/60 p-4 transition hover:border-blue-300 dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-cyan-500/40"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-blue-500/10 px-2.5 py-0.5 text-[10px] font-extrabold text-blue-700 dark:text-cyan-300">
                        {m.counseling} • {m.instituteType} • {m.quota} • R{m.round}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                          m.chance === 'Safe'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : m.chance === 'Moderate'
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {m.chance}
                      </span>
                    </div>
                    <h3 className="mt-2.5 line-clamp-2 text-sm font-extrabold text-slate-900 dark:text-white">
                      {m.institute}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                      {m.program}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-200/80 pt-2.5 text-xs dark:border-white/10">
                    <span className="text-slate-500 dark:text-slate-400">
                      Open: <strong>{m.openingRank.toLocaleString('en-IN')}</strong>
                    </span>
                    <span className="font-extrabold text-slate-900 dark:text-white">
                      Close: {m.closingRank.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Proper Server-Side Pagination */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-white/10">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Showing page <strong className="text-slate-900 dark:text-white">{data.page}</strong> of{' '}
                <strong className="text-slate-900 dark:text-white">{data.totalPages}</strong> ({data.totalMatches} matches)
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={data.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 disabled:opacity-40 dark:border-white/15 dark:text-slate-200"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={data.page >= data.totalPages}
                  onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 disabled:opacity-40 dark:border-white/15 dark:text-slate-200"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
