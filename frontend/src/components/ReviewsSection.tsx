'use client';

import { Pause, Play, Quote, Star, Verified } from 'lucide-react';
import { useState } from 'react';

interface ReviewItem {
  name: string;
  city: string;
  college: string;
  board: string;
  rating: number;
  text: string;
}

const REVIEWS_ROW_1: ReviewItem[] = [
  {
    name: 'Aarav Sharma',
    city: 'Jaipur',
    college: 'NIT Kurukshetra • ECE',
    board: 'JoSAA + CSAB',
    rating: 5,
    text: 'Was ready to freeze a lower branch in Round 3. Their float roadmap upgraded me by 14 preferences in CSAB.',
  },
  {
    name: 'Riya Malhotra',
    city: 'New Delhi',
    college: 'DTU • Mechanical',
    board: 'JAC Delhi',
    rating: 5,
    text: 'My parents were super stressed about Delhi quota rules. The priority PDF made choice locking effortless.',
  },
  {
    name: 'Harsh Vardhan',
    city: 'Lucknow',
    college: 'IET Lucknow • CSE',
    board: 'AKTU UPTAC',
    rating: 5,
    text: 'At 78k rank I thought CSE in a govt college was impossible. Smart round-wise locking got me IET!',
  },
  {
    name: 'Sneha Patel',
    city: 'Indore',
    college: 'SGSITS Indore • IT',
    board: 'MPDTE',
    rating: 5,
    text: 'Zero hidden charges, instant UPI checkout, and their mentor checked every single document before verification.',
  },
  {
    name: 'Kabir Mehta',
    city: 'Chandigarh',
    college: 'IIIT Una • CSE',
    board: 'CSAB Special',
    rating: 5,
    text: 'Best ₹799 I spent. Caught a vacant IIIT CSE seat in Special Round 2 without risking my earlier allotment.',
  },
];

const REVIEWS_ROW_2: ReviewItem[] = [
  {
    name: 'Ananya Verma',
    city: 'Noida',
    college: 'USICT Dwarka • IT',
    board: 'IPU GGSIPU',
    rating: 5,
    text: 'Clear Shift-1 vs Shift-2 priority order saved me from picking the wrong campus during spot counseling.',
  },
  {
    name: 'Rohit Deshmukh',
    city: 'Faridabad',
    college: 'JC Bose YMCA • ECE',
    board: 'HSTES Haryana',
    rating: 5,
    text: 'Physical spot round checklist and live WhatsApp alerts helped me lock YMCA ECE on the very first day.',
  },
  {
    name: 'Pranav Nair',
    city: 'Kochi',
    college: 'NIT Calicut • Civil',
    board: 'JoSAA Pass',
    rating: 5,
    text: 'Followed College Info on YouTube for months—the paid preference sheet is 10x more detailed and tailored to rank.',
  },
  {
    name: 'Ishita Bansal',
    city: 'Patiala',
    college: 'UIET Chandigarh • CSE',
    board: 'JAC Chandigarh',
    rating: 5,
    text: 'Explained fee refund and withdrawal dates clearly so we could safely keep both JAC and JoSAA options open.',
  },
];

function ReviewCard({ item }: { item: ReviewItem }) {
  return (
    <div className="w-80 shrink-0 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-transform duration-300 hover:-translate-y-1 hover:shadow-md dark:border-white/10 dark:bg-[#0B1221] sm:w-96">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-0.5 text-amber-500">
          {Array.from({ length: item.rating }).map((_, idx) => (
            <Star key={idx} className="h-3.5 w-3.5 fill-current" />
          ))}
        </div>
        <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-700 dark:border-cyan-400/30 dark:bg-cyan-500/10 dark:text-cyan-300">
          {item.board}
        </span>
      </div>

      <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
        <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-500 dark:text-cyan-400" />
        <span>“{item.text}”</span>
      </p>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-white/5">
        <div>
          <p className="flex items-center gap-1 text-xs font-bold text-slate-900 dark:text-white">
            {item.name}
            <Verified className="h-3.5 w-3.5 text-emerald-500" />
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {item.city} • <span className="font-semibold text-emerald-600 dark:text-emerald-400">{item.college}</span>
          </p>
        </div>
      </div>
    </div>
  );
}

export function ReviewsSection() {
  const [paused, setPaused] = useState(false);

  return (
    <section
      id="reviews"
      className="overflow-hidden border-t border-slate-200/80 bg-slate-50/70 py-14 dark:border-white/10 dark:bg-[#070D1C]"
    >
      <div className="mx-auto mb-8 flex max-w-7xl flex-wrap items-end justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-300">
            <Star className="h-4 w-4 fill-current" />
            Verified Student & Parent Reviews
          </span>
          <h2 className="font-display mt-1.5 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            4.9/5 Rated Across 1,200+ Counseling Journeys
          </h2>
        </div>

        <button
          onClick={() => setPaused((p) => !p)}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
        >
          {paused ? (
            <>
              <Play className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
              Resume Stream
            </>
          ) : (
            <>
              <Pause className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
              Pause Reviews
            </>
          )}
        </button>
      </div>

      {/* Lightweight GPU CSS Marquee Row 1 */}
      <div className="marquee-track relative flex overflow-hidden">
        <div
          style={{ animationPlayState: paused ? 'paused' : 'running' }}
          className="animate-marquee-left flex shrink-0 gap-4 pr-4 will-change-transform"
        >
          {[...REVIEWS_ROW_1, ...REVIEWS_ROW_1].map((item, idx) => (
            <ReviewCard key={`r1-${item.name}-${idx}`} item={item} />
          ))}
        </div>
      </div>

      {/* Lightweight GPU CSS Marquee Row 2 (Opposite Direction) */}
      <div className="marquee-track relative mt-4 flex overflow-hidden">
        <div
          style={{ animationPlayState: paused ? 'paused' : 'running' }}
          className="animate-marquee-right flex shrink-0 gap-4 pr-4 will-change-transform"
        >
          {[...REVIEWS_ROW_2, ...REVIEWS_ROW_2].map((item, idx) => (
            <ReviewCard key={`r2-${item.name}-${idx}`} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
}
