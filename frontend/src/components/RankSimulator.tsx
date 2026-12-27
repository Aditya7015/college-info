'use client';

import { apiFetch } from '@/lib/api';
import { motion } from 'framer-motion';
import { Calculator, Loader2, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

interface JosaaMatch {
  id: string;
  institute: string;
  instituteType: string;
  program: string;
  quota: string;
  seatType: string;
  round: number;
  openingRank: number;
  closingRank: number;
  chance: 'Safe' | 'Moderate' | 'Ambitious';
  confidence: number;
}

interface Prediction {
  board: string;
  target: string;
  chance: 'Safe' | 'Moderate' | 'Dream';
  confidence: number;
}

export function RankSimulator() {
  const [rank, setRank] = useState<string>('35000');
  const [category, setCategory] = useState<string>('GENERAL');
  const [domicile, setDomicile] = useState<string>('UP');
  const [examType, setExamType] = useState<'JEE_MAIN' | 'JEE_ADV'>('JEE_MAIN');
  const [josaaRound, setJosaaRound] = useState<number>(5);
  const [instFilter, setInstFilter] = useState<string>('ALL');
  const [josaaMatches, setJosaaMatches] = useState<JosaaMatch[]>([]);
  const [josaaLoading, setJosaaLoading] = useState<boolean>(false);

  useEffect(() => {
    const numRank = Math.max(100, Number(rank.replace(/\D/g, '')) || 35000);
    const timer = setTimeout(async () => {
      setJosaaLoading(true);
      try {
        const params = new URLSearchParams({
          rank: String(numRank),
          examType,
          category,
          homeState: domicile,
          round: String(josaaRound),
          instituteType: instFilter,
          limit: '18',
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
    }, 320);
    return () => clearTimeout(timer);
  }, [rank, category, domicile, examType, josaaRound, instFilter]);

  const predictions = useMemo<Prediction[]>(() => {
    const parsed = Math.max(100, Number(rank.replace(/\D/g, '')) || 35000);
    const factor =
      category === 'OBC-NCL'
        ? 0.72
        : category === 'EWS'
        ? 0.85
        : category === 'SC'
        ? 0.35
        : category === 'ST'
        ? 0.25
        : 1;
    const effective = Math.round(parsed * factor);

    const list: Prediction[] = [];

    if (effective <= 22000) {
      list.push({
        board: 'JoSAA',
        target: 'Top NITs (Trichy / Surathkal / Warangal) Core & ECE',
        chance: 'Safe',
        confidence: 88,
      });
      list.push({
        board: 'JAC Delhi',
        target: 'DTU / NSUT CSE & Software Engineering',
        chance: domicile === 'Delhi' ? 'Safe' : 'Moderate',
        confidence: domicile === 'Delhi' ? 86 : 64,
      });
    } else if (effective <= 60000) {
      list.push({
        board: 'JoSAA + CSAB',
        target: 'Mid NITs (ECE/EE) & IIITs (CSE/IT) via Special Rounds',
        chance: 'Safe',
        confidence: 84,
      });
      list.push({
        board: 'JAC Delhi',
        target: 'DTU / NSUT / IIIT-D Spot & Upgradation Rounds',
        chance: domicile === 'Delhi' ? 'Safe' : 'Dream',
        confidence: domicile === 'Delhi' ? 80 : 42,
      });
    } else if (effective <= 140000) {
      list.push({
        board: 'CSAB Special',
        target: 'North-East NITs, IIITs & Top GFTIs (BIT Mesra / PEC)',
        chance: 'Moderate',
        confidence: 68,
      });
      list.push({
        board: domicile === 'UP' ? 'AKTU (UPTAC)' : 'IPU / MPDTE / HSTES',
        target:
          domicile === 'UP'
            ? 'IET Lucknow / KNIT / JSS Noida CSE-IT'
            : 'USICT / MAIT / SGSITS / YMCA Top Branches',
        chance: 'Safe',
        confidence: 89,
      });
    } else {
      list.push({
        board: 'AKTU / IPU / HSTES',
        target: 'Top State Govt & Private CSE/IT (Choice-Locking Critical)',
        chance: 'Safe',
        confidence: 82,
      });
      list.push({
        board: 'CSAB Spot',
        target: 'GFTIs & Emerging IIITs (Branch-Flexible Strategy)',
        chance: 'Dream',
        confidence: 45,
      });
    }

    list.push({
      board: 'State Backup',
      target:
        domicile === 'MP'
          ? 'MPDTE: SGSITS / IET DAVV / JEC'
          : domicile === 'Haryana'
          ? 'HSTES: JC Bose YMCA / DCRUST'
          : 'JAC Chandigarh / IPU Spot Round Backup',
      chance: effective <= 95000 ? 'Safe' : 'Moderate',
      confidence: effective <= 95000 ? 90 : 72,
    });

    return list;
  }, [rank, category, domicile]);

  return (
    <section id="simulator" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-cyan-500/20 dark:bg-gradient-to-br dark:from-[#0B1221] dark:via-[#0E172A] dark:to-[#081020] sm:p-10">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-300">
              <Calculator className="h-4 w-4" />
              Instant Rank Simulator (No OTP Wall)
            </span>
            <h2 className="font-display mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
              Check Your Multi-Board Admission Chances
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Enter your JEE Main CRL rank to preview realistic targets across JoSAA,
              CSAB, and State Counselings.
            </p>

            <div className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  JEE Main CRL Rank
                </label>
                <input
                  type="number"
                  min={1}
                  max={1500000}
                  value={rank}
                  onChange={(e) => setRank(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-900 outline-none transition focus:border-blue-500 dark:border-white/15 dark:bg-black/30 dark:text-white dark:focus:border-cyan-400"
                  placeholder="e.g. 35000"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#090F1D] dark:text-white dark:focus:border-cyan-400"
                  >
                    <option value="GENERAL">General</option>
                    <option value="OBC-NCL">OBC-NCL</option>
                    <option value="EWS">EWS</option>
                    <option value="SC">SC</option>
                    <option value="ST">ST</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Home State
                  </label>
                  <select
                    value={domicile}
                    onChange={(e) => setDomicile(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#090F1D] dark:text-white dark:focus:border-cyan-400"
                  >
                    <option value="UP">Uttar Pradesh</option>
                    <option value="Delhi">Delhi NCR</option>
                    <option value="MP">Madhya Pradesh</option>
                    <option value="Haryana">Haryana</option>
                    <option value="Other">Other State</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-center space-y-3.5 lg:col-span-7">
            {predictions.map((item) => {
              const badgeColor =
                item.chance === 'Safe'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : item.chance === 'Moderate'
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300';
              const barColor =
                item.chance === 'Safe'
                  ? 'bg-emerald-500'
                  : item.chance === 'Moderate'
                  ? 'bg-amber-500'
                  : 'bg-rose-500';

              return (
                <motion.div
                  key={item.board + item.target}
                  layout
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.04]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-cyan-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      {item.board}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badgeColor}`}
                    >
                      {item.chance} ({item.confidence}%)
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                    {item.target}
                  </p>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${item.confidence}%` }}
                      transition={{ duration: 0.45 }}
                      className={`h-full rounded-full ${barColor}`}
                    />
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Live JoSAA Cutoffs College & Branch List */}
        <div className="mt-8 border-t border-slate-200 pt-6 dark:border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-blue-600 dark:text-cyan-400">
                OFFICIAL JoSAA 2024 CUTOFFS • ROUND {josaaRound}
              </span>
              <h3 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
                Predicted JoSAA Colleges & Branches ({josaaMatches.length})
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(['JEE_MAIN', 'JEE_ADV'] as const).map((et) => (
                <button
                  key={et}
                  type="button"
                  onClick={() => {
                    setExamType(et);
                    setInstFilter('ALL');
                  }}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    examType === et
                      ? 'bg-blue-600 text-white dark:bg-cyan-500 dark:text-slate-950'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 dark:border-white/15 dark:bg-white/5 dark:text-slate-300'
                  }`}
                >
                  {et === 'JEE_MAIN' ? 'JEE Main (NIT/IIIT/GFTI)' : 'JEE Adv (IITs)'}
                </button>
              ))}
              <select
                value={josaaRound}
                onChange={(e) => setJosaaRound(Number(e.target.value))}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-900 dark:border-white/15 dark:bg-[#090F1D] dark:text-white"
              >
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    Round {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {josaaLoading ? (
            <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600 dark:text-cyan-400" />
              Matching your rank against JoSAA Round {josaaRound} cutoffs...
            </div>
          ) : josaaMatches.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              Adjust your rank, category, or exam mode to view matching JoSAA institutes.
            </p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {josaaMatches.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.03]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-blue-500/10 px-2 py-0.5 text-[10px] font-extrabold text-blue-700 dark:text-cyan-300">
                      {m.instituteType} • {m.quota}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        m.chance === 'Safe'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : m.chance === 'Moderate'
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {m.chance} ({m.confidence}%)
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm font-bold text-slate-900 dark:text-white">
                    {m.institute}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                    {m.program}
                  </p>
                  <p className="mt-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    OR: {m.openingRank.toLocaleString('en-IN')} • CR:{' '}
                    <strong className="text-slate-900 dark:text-white">
                      {m.closingRank.toLocaleString('en-IN')}
                    </strong>
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
