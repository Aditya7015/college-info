'use client';

import { apiFetch } from '@/lib/api';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Bot,
  MessageSquareText,
  RotateCcw,
  Send,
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

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  suggestedCourses?: SuggestedCourse[];
  poweredBy?: 'gemini' | 'advisor';
}

const STARTER_PROMPTS = [
  'Which plan is best for 45k JEE rank?',
  'Difference between JoSAA and CSAB rounds?',
  'How do JAC Delhi & IPU plans work?',
  'How does 0% fee UPI checkout work?',
];

export function AiChatbotWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [geminiEnabled, setGeminiEnabled] = useState<boolean | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'Hi! I am the College Info AI Counselor. Share your JEE Main rank, category, home state, or target board (JoSAA, CSAB, AKTU, JAC Delhi, IPU, MPDTE, HSTES) and I will help you pick the right strategy & plan.',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    apiFetch<{ geminiEnabled: boolean; model: string }>('/chat/status')
      .then((res) => setGeminiEnabled(res.geminiEnabled))
      .catch(() => setGeminiEnabled(false));
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending, open]);

  if (pathname?.startsWith('/admin')) {
    return null;
  }

  const sendMessage = async (textOverride?: string) => {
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
        suggestedCourses?: SuggestedCourse[];
        poweredBy?: 'gemini' | 'advisor';
      }>('/chat', {
        method: 'POST',
        body: JSON.stringify({ message: content, history }),
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: res.reply,
          suggestedCourses: res.suggestedCourses,
          poweredBy: res.poweredBy,
        },
      ]);
      if (res.poweredBy === 'gemini') setGeminiEnabled(true);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'model',
          text: 'Unable to reach the counseling server right now. You can browse all plans directly at /courses or try again in a moment.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const resetChat = () => {
    setMessages([
      {
        id: 'welcome',
        role: 'model',
        text: 'Chat cleared! Ask me about JEE ranks, JoSAA/CSAB choice filling, state counselings, or any College Info plan.',
      },
    ]);
  };

  return (
    <>
      {/* Floating AI Chatbot Trigger */}
      <div className="fixed bottom-5 right-5 z-40">
        <AnimatePresence>
          {!open && (
            <motion.button
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setOpen(true)}
              aria-label="Open College Info AI Chatbot"
              className="group inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 px-4 py-3 text-xs font-extrabold text-white shadow-2xl shadow-blue-600/35 ring-2 ring-white/80 transition dark:ring-slate-900"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20">
                <Bot className="h-4 w-4" />
              </span>
              <span className="text-left leading-tight">
                <span className="block text-[10px] font-semibold text-blue-100">
                  {geminiEnabled ? 'Gemini AI Live' : 'AI Counselor'}
                </span>
                <span>Ask About Ranks & Plans</span>
              </span>
              <Sparkles className="h-4 w-4 text-amber-300" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Expandable AI Chat Drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            className="fixed bottom-4 right-4 z-50 flex h-[540px] max-h-[82vh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-white/15 dark:bg-[#0B1221] sm:w-[400px]"
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-gradient-to-r from-blue-700 via-indigo-700 to-cyan-600 px-4 py-3.5 text-white">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 backdrop-blur">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-extrabold leading-tight">
                    College Info AI Counselor
                  </h3>
                  <p className="flex items-center gap-1.5 text-[10px] font-medium text-blue-100">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                    {geminiEnabled ? 'Powered by Google Gemini AI' : 'Smart Counseling Advisor'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={resetChat}
                  title="Reset conversation"
                  className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setOpen(false)}
                  aria-label="Close AI Chatbot"
                  className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-4 dark:bg-[#060B18]/70"
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
                      msg.role === 'user'
                        ? 'rounded-br-sm bg-blue-600 font-medium text-white'
                        : 'rounded-bl-sm border border-slate-200 bg-white text-slate-800 dark:border-white/10 dark:bg-[#0E172A] dark:text-slate-200'
                    }`}
                  >
                    {msg.text}
                  </div>

                  {msg.suggestedCourses && msg.suggestedCourses.length > 0 && (
                    <div className="mt-2 w-[92%] space-y-1.5">
                      {msg.suggestedCourses.map((course) => (
                        <Link
                          key={course.slug}
                          href={`/courses/${course.slug}`}
                          onClick={() => setOpen(false)}
                          className="flex items-center justify-between gap-2 rounded-xl border border-blue-200/80 bg-white px-3 py-2 text-xs shadow-sm transition hover:border-blue-500 dark:border-cyan-500/25 dark:bg-[#0B1221]"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-bold text-slate-900 dark:text-white">
                              {course.title}
                            </p>
                            <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                              ₹{course.priceInr}{' '}
                              <span className="text-slate-400 line-through">
                                ₹{course.originalPriceInr}
                              </span>{' '}
                              • 0% Fee UPI
                            </p>
                          </div>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-cyan-400" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {sending && (
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <span className="inline-flex h-2 w-2 animate-ping rounded-full bg-blue-600 dark:bg-cyan-400" />
                  Analyzing counseling data...
                </div>
              )}

              {messages.length <= 1 && !sending && (
                <div className="pt-2">
                  <p className="mb-2 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <MessageSquareText className="h-3 w-3" />
                    Quick Questions
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        onClick={() => sendMessage(prompt)}
                        className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-left text-[11px] font-semibold text-slate-700 transition hover:border-blue-400 hover:text-blue-600 dark:border-white/10 dark:bg-[#0B1221] dark:text-slate-200 dark:hover:border-cyan-400/50"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex items-center gap-2 border-t border-slate-200 bg-white p-3 dark:border-white/10 dark:bg-[#0B1221]"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask rank, NIT/IIIT, or plan..."
                disabled={sending}
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-white/[0.04] dark:text-white"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow transition hover:brightness-110 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
