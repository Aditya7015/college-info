'use client';

import { apiFetch } from '@/lib/api';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Bot, RotateCcw, Send, X } from 'lucide-react';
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
}

const STARTER_PROMPTS = [
  'Predict colleges for my JEE rank',
  'JoSAA + CSAB vs State counseling?',
  'Best plan for Delhi / UP / State',
];

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-slate-950 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function AiChatbotWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'Hi! I am your personal College Info Counseling Agent. Share your JEE Main rank, category, and home state — I will predict your best college & counseling options!',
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
        },
      ]);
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

  const resetChat = () => {
    setMessages([
      {
        id: 'welcome',
        role: 'model',
        text: 'Hi! I am your personal College Info Counseling Agent. Share your JEE Main rank, category, and home state — I will predict your best college & counseling options!',
      },
    ]);
  };

  return (
    <>
      {/* Simple Circular Bot Icon Launcher */}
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

      {/* Personalized College Info Agent Chat Window */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-4 right-4 z-50 flex h-[480px] max-h-[82vh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/15 dark:bg-[#0B1221] sm:bottom-5 sm:right-5 sm:w-[370px]"
          >
            {/* Branded College Info Header (No Third-Party AI Badge) */}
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
                    Online • Rank & Counseling Advisor
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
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

            {/* Messages */}
            <div
              ref={scrollRef}
              className="flex-1 space-y-2.5 overflow-y-auto bg-slate-50/70 p-3.5 dark:bg-[#060B18]/70"
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'rounded-br-sm bg-blue-600 text-white'
                        : 'rounded-bl-sm border border-slate-200 bg-white text-slate-800 dark:border-white/10 dark:bg-[#0E172A] dark:text-slate-200'
                    }`}
                  >
                    {msg.role === 'model' ? renderFormattedText(msg.text) : msg.text}
                  </div>

                  {msg.suggestedCourses && msg.suggestedCourses.length > 0 && (
                    <div className="mt-1.5 w-[90%] space-y-1">
                      {msg.suggestedCourses.slice(0, 2).map((course) => (
                        <Link
                          key={course.slug}
                          href={`/courses/${course.slug}`}
                          onClick={() => setOpen(false)}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] transition hover:border-blue-500 dark:border-white/10 dark:bg-[#0B1221]"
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
                  Predicting best options...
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
                placeholder="Share rank, category & home state..."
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
