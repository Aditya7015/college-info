'use client';

import { apiFetch } from '@/lib/api';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Bot,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

interface SuggestedCourse {
  slug: string;
  title: string;
  priceInr: number;
  originalPriceInr: number;
  badge: string | null;
}

interface CollegeMatchCard {
  id: string;
  counseling: string;
  institute: string;
  program: string;
  quota: string;
  round: number;
  closingRank: number;
  chance: 'Safe' | 'Moderate' | 'Ambitious';
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  collegeMatches?: CollegeMatchCard[];
  recommendedBoards?: string[];
  suggestedCourses?: SuggestedCourse[];
}

const STARTER_PROMPTS = [
  'Best colleges & counseling for my rank',
  'JoSAA + CSAB vs State counseling?',
  'Safe NIT / IIIT options right now',
];

const QUICK_CATEGORIES = ['OPEN', 'OBC-NCL', 'EWS', 'SC', 'ST'];
const QUICK_STATES = [
  'Uttar Pradesh',
  'Delhi',
  'Madhya Pradesh',
  'Haryana',
  'Rajasthan',
  'West Bengal',
  'Chandigarh',
  'Maharashtra',
  'Bihar',
  'Punjab',
  'Karnataka',
  'Gujarat',
  'Odisha',
  'Telangana',
];

function renderFormattedLines(text: string) {
  const lines = text.split('\n').filter((l) => l.trim().length > 0);
  return (
    <div className="space-y-1.5">
      {lines.map((line, lIdx) => {
        const trimmed = line.trim();
        const isBullet = /^[-•*]\s+/.test(trimmed);
        const clean = isBullet ? trimmed.replace(/^[-•*]\s+/, '') : trimmed;
        const parts = clean.split(/(\*\*[^*]+\*\*)/g);
        const rendered = parts.map((part, pIdx) => {
          if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            return (
              <strong key={pIdx} className="font-bold text-slate-950 dark:text-white">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <span key={pIdx}>{part}</span>;
        });

        if (isBullet) {
          return (
            <div key={lIdx} className="flex items-start gap-1.5 pl-0.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500 dark:bg-cyan-400" />
              <p className="flex-1 text-xs leading-relaxed">{rendered}</p>
            </div>
          );
        }
        return (
          <p key={lIdx} className="text-xs leading-relaxed">
            {rendered}
          </p>
        );
      })}
    </div>
  );
}

export function AiChatbotWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showProfileBar, setShowProfileBar] = useState(true);
  const [rankInput, setRankInput] = useState('42000');
  const [categoryInput, setCategoryInput] = useState('OPEN');
  const [stateInput, setStateInput] = useState('Uttar Pradesh');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: '**Welcome to College Info Agent!**\nSelect your Rank, Category & Home State above (or type any question below) for instant cutoff matches & rank-matched counseling guidance.',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending, open]);

  if (pathname?.startsWith('/admin')) {
    return null;
  }

  const sendMessage = async (
    textOverride?: string,
    profileOverride?: { rank?: number; category?: string; homeState?: string },
  ) => {
    const content = (textOverride ?? input).trim();
    if (!content || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: content,
    };

    const history = messages
      .filter((m) => m.id !== 'welcome')
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInput('');
    setSending(true);

    try {
      const res = await apiFetch<{
        reply: string;
        collegeMatches?: CollegeMatchCard[];
        recommendedBoards?: string[];
        suggestedCourses?: SuggestedCourse[];
      }>('/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: content,
          history,
          ...(profileOverride ? { profile: profileOverride } : {}),
        }),
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: res.reply,
          collegeMatches: res.collegeMatches,
          recommendedBoards: res.recommendedBoards,
          suggestedCourses: res.suggestedCourses,
        },
      ]);
      if (profileOverride) {
        setShowProfileBar(false);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'model',
          text: 'Could not connect right now. Please try again in a moment.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handlePredictFromBar = () => {
    const numericRank = Math.max(1, Number(rankInput.replace(/\D/g, '')) || 42000);
    const label = `Predict best colleges & counseling for Rank ${numericRank.toLocaleString('en-IN')}, ${categoryInput}, Home State: ${stateInput}`;
    sendMessage(label, {
      rank: numericRank,
      category: categoryInput,
      homeState: stateInput,
    });
  };

  const resetChat = () => {
    setShowProfileBar(true);
    setMessages([
      {
        id: 'welcome',
        role: 'model',
        text: '**Welcome to College Info Agent!**\nSelect your Rank, Category & Home State above (or type any question below) for instant cutoff matches & rank-matched counseling guidance.',
      },
    ]);
  };

  return (
    <>
      <div className="fixed bottom-4 right-4 z-40 sm:bottom-5 sm:right-5">
        <AnimatePresence>
          {!open && (
            <motion.button
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => setOpen(true)}
              aria-label="Open College Info Counseling Agent"
              title="College Info Counseling Agent"
              className="relative flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-xl shadow-blue-600/35 ring-2 ring-white transition dark:ring-slate-900 sm:h-14 sm:w-14"
            >
              <Bot className="h-5 w-5 sm:h-6 sm:w-6" />
              <span className="absolute right-0.5 top-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-400 dark:border-slate-900" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-4 right-4 z-50 flex h-[540px] max-h-[86vh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/15 dark:bg-[#0B1221] sm:bottom-5 sm:right-5 sm:w-[400px]"
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-3 text-white">
              <div className="flex items-center gap-2.5">
                <img
                  src="/images/college-info-logo.webp"
                  alt="College Info"
                  className="h-8 w-8 rounded-lg border border-white/25 bg-black object-cover"
                />
                <div>
                  <h3 className="font-display text-sm font-bold leading-tight">
                    College Info Agent
                  </h3>
                  <p className="flex items-center gap-1 text-[10px] font-medium text-blue-50">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                    9-Board Rank & Counseling Predictor
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setShowProfileBar((v) => !v)}
                  title="Quick Rank Profile"
                  className="flex items-center gap-1 rounded-lg bg-white/15 px-2 py-1 text-[10px] font-bold text-white transition hover:bg-white/25"
                >
                  <SlidersHorizontal className="h-3 w-3" />
                  Profile
                  {showProfileBar ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                </button>
                <button
                  onClick={resetChat}
                  title="New conversation"
                  className="rounded-lg p-1.5 text-white/85 transition hover:bg-white/15"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setOpen(false)}
                  aria-label="Close College Info Agent"
                  className="rounded-lg p-1.5 text-white/85 transition hover:bg-white/15"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Guided Rank Profile Bar */}
            {showProfileBar && (
              <div className="border-b border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-white/10 dark:bg-[#0F172A]">
                <div className="grid grid-cols-3 gap-1.5">
                  <div>
                    <label className="mb-0.5 block text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      JEE Rank
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={rankInput}
                      onChange={(e) => setRankInput(e.target.value)}
                      placeholder="42000"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-bold text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#0B1221] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Category
                    </label>
                    <select
                      value={categoryInput}
                      onChange={(e) => setCategoryInput(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-1.5 py-1.5 text-xs font-bold text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#0B1221] dark:text-white"
                    >
                      {QUICK_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Home State
                    </label>
                    <select
                      value={stateInput}
                      onChange={(e) => setStateInput(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-1.5 py-1.5 text-xs font-bold text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#0B1221] dark:text-white"
                    >
                      {QUICK_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handlePredictFromBar}
                  disabled={sending}
                  className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-3 py-1.5 text-xs font-extrabold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Predict Colleges &amp; Best Counseling
                </button>
              </div>
            )}

            {/* Messages */}
            <div
              ref={scrollRef}
              className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-3.5 dark:bg-[#060B18]/70"
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'rounded-br-sm bg-blue-600 text-white'
                        : 'rounded-bl-sm border border-slate-200 bg-white text-slate-800 shadow-sm dark:border-white/10 dark:bg-[#0E172A] dark:text-slate-200'
                    }`}
                  >
                    {msg.role === 'model' ? renderFormattedLines(msg.text) : msg.text}
                  </div>

                  {/* Priority Counseling Badges */}
                  {msg.recommendedBoards && msg.recommendedBoards.length > 0 && (
                    <div className="mt-1.5 flex w-[92%] flex-wrap items-center gap-1">
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        Priority Boards:
                      </span>
                      {msg.recommendedBoards.map((board) => (
                        <span
                          key={board}
                          className="rounded-full bg-blue-500/10 px-2 py-0.5 text-[10px] font-extrabold text-blue-700 dark:bg-cyan-500/15 dark:text-cyan-300"
                        >
                          {board}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Structured College Match Cards */}
                  {msg.collegeMatches && msg.collegeMatches.length > 0 && (
                    <div className="mt-1.5 w-[92%] space-y-1.5">
                      {msg.collegeMatches.slice(0, 4).map((m) => (
                        <div
                          key={m.id}
                          className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm dark:border-white/10 dark:bg-[#0B1221]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-slate-700 dark:bg-white/10 dark:text-slate-200">
                              {m.counseling.replace('_', ' ')} • {m.quota} • R{m.round}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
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
                          <p className="mt-1 text-[11px] font-extrabold text-slate-900 dark:text-white">
                            {m.institute}
                          </p>
                          <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                            <span className="truncate">{m.program}</span>
                            <span className="shrink-0 font-bold text-slate-700 dark:text-slate-200">
                              Close: {m.closingRank.toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Rank-Matched Counseling Plans */}
                  {msg.suggestedCourses && msg.suggestedCourses.length > 0 && (
                    <div className="mt-1.5 w-[92%] space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Recommended Plan for Your Rank
                      </p>
                      {msg.suggestedCourses.slice(0, 2).map((course) => (
                        <Link
                          key={course.slug}
                          href={`/courses/${course.slug}`}
                          onClick={() => setOpen(false)}
                          className="flex items-center justify-between gap-2 rounded-xl border border-blue-500/25 bg-blue-50/70 px-3 py-2 text-[11px] transition hover:border-blue-500 dark:border-cyan-500/25 dark:bg-cyan-950/30"
                        >
                          <span className="truncate font-bold text-slate-900 dark:text-white">
                            {course.title} •{' '}
                            <span className="text-emerald-600 dark:text-emerald-400">
                              ₹{course.priceInr}
                            </span>
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-cyan-400" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {sending && (
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Analyzing 9 counseling boards for your rank...
                </p>
              )}

              {messages.length <= 1 && !sending && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => sendMessage(prompt)}
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 transition hover:border-blue-400 hover:text-blue-600 dark:border-white/10 dark:bg-[#0B1221] dark:text-slate-200"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex items-center gap-2 border-t border-slate-200 bg-white p-2.5 dark:border-white/10 dark:bg-[#0B1221]"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a follow-up (e.g. CSE in UP?)..."
                disabled={sending}
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-white/[0.04] dark:text-white"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white transition hover:bg-blue-700 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
