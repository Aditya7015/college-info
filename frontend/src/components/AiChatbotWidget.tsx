'use client';

import { API_URL, apiFetch } from '@/lib/api';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Bot,
  ChevronDown,
  ChevronUp,
  Mic,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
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
  isVoice?: boolean;
  audioBase64?: string;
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
  const [voiceReplyEnabled, setVoiceReplyEnabled] = useState(true);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: '**Welcome to College Info Agent!**\nSelect your Rank, Category & Home State above (or tap the mic to speak) for instant cutoff matches & rank-matched counseling guidance.',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const cancelRecordingRef = useRef(false);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending, open, recording]);

  const stopAudioPlayback = () => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current.src = '';
      audioPlayerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingMessageId(null);
  };

  useEffect(() => {
    return () => {
      stopAudioPlayback();
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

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

  const playReplyAudio = async (messageId: string, text: string, cachedBase64?: string) => {
    if (playingMessageId === messageId) {
      stopAudioPlayback();
      return;
    }
    stopAudioPlayback();
    setPlayingMessageId(messageId);

    const playBase64 = (b64: string) => {
      const audio = new Audio(`data:audio/mpeg;base64,${b64}`);
      audioPlayerRef.current = audio;
      audio.onended = () => setPlayingMessageId(null);
      audio.onerror = () => setPlayingMessageId(null);
      audio.play().catch(() => setPlayingMessageId(null));
    };

    if (cachedBase64) {
      playBase64(cachedBase64);
      return;
    }

    try {
      const ttsRes = await apiFetch<{ audioBase64: string | null }>('/chat/tts', {
        method: 'POST',
        body: JSON.stringify({ text }),
      });
      if (ttsRes.audioBase64) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === messageId ? { ...m, audioBase64: ttsRes.audioBase64 ?? undefined } : m,
          ),
        );
        playBase64(ttsRes.audioBase64);
        return;
      }
    } catch {
      // Fallback to browser SpeechSynthesis below
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const clean = text.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/[*_`#>•]/g, ' ');
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = /[\u0900-\u097F]/.test(clean) ? 'hi-IN' : 'en-IN';
      utter.rate = 1.03;
      utter.onend = () => setPlayingMessageId(null);
      utter.onerror = () => setPlayingMessageId(null);
      window.speechSynthesis.speak(utter);
    } else {
      setPlayingMessageId(null);
    }
  };

  const sendVoiceBlob = async (blob: Blob, mimeType: string) => {
    const tempId = `u-voice-${Date.now()}`;
    const history = messages
      .filter((m) => m.id !== 'welcome')
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [
      ...prev,
      { id: tempId, role: 'user', text: 'Transcribing voice message...', isVoice: true },
    ]);
    setSending(true);
    setVoiceError(null);

    try {
      const form = new FormData();
      const ext = mimeType.includes('mp4') ? 'm4a' : mimeType.includes('ogg') ? 'ogg' : 'webm';
      form.append('audio', new File([blob], `voice.${ext}`, { type: mimeType || 'audio/webm' }));
      form.append('history', JSON.stringify(history));
      form.append('includeAudio', String(voiceReplyEnabled));

      const res = await fetch(`${API_URL}/chat/voice`, {
        method: 'POST',
        body: form,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || 'Could not process voice message.');
      }

      const replyId = `m-${Date.now()}`;
      setMessages((prev) => [
        ...prev.map((m) =>
          m.id === tempId ? { ...m, text: data.transcript || 'Voice message' } : m,
        ),
        {
          id: replyId,
          role: 'model',
          text: data.reply,
          audioBase64: data.audioBase64,
          collegeMatches: data.collegeMatches,
          recommendedBoards: data.recommendedBoards,
          suggestedCourses: data.suggestedCourses,
        },
      ]);

      if (voiceReplyEnabled) {
        playReplyAudio(replyId, data.reply, data.audioBase64);
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setVoiceError(
        err instanceof Error ? err.message : 'Voice message failed. Please try again.',
      );
    } finally {
      setSending(false);
    }
  };

  const startVoiceRecording = async () => {
    if (sending || recording) return;
    setVoiceError(null);
    stopAudioPlayback();

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setVoiceError('Voice recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeCandidates = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const chosenMime =
        mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      cancelRecordingRef.current = false;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        if (recordTimerRef.current) {
          clearInterval(recordTimerRef.current);
          recordTimerRef.current = null;
        }
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setRecording(false);
        setRecordSeconds(0);

        if (cancelRecordingRef.current) {
          audioChunksRef.current = [];
          return;
        }

        const finalMime = recorder.mimeType || chosenMime || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: finalMime });
        audioChunksRef.current = [];
        if (blob.size < 400) {
          setVoiceError('Recording was too short. Hold or speak for at least 1 second.');
          return;
        }
        void sendVoiceBlob(blob, finalMime);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = setInterval(() => {
        setRecordSeconds((s) => {
          if (s >= 59) {
            recorder.stop();
            return 0;
          }
          return s + 1;
        });
      }, 1000);
    } catch {
      setVoiceError('Microphone access denied. Please allow mic permission in your browser.');
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      cancelRecordingRef.current = false;
      mediaRecorderRef.current.stop();
    }
  };

  const cancelVoiceRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      cancelRecordingRef.current = true;
      mediaRecorderRef.current.stop();
    }
  };

  const resetChat = () => {
    stopAudioPlayback();
    setVoiceError(null);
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
                  type="button"
                  onClick={() => {
                    const next = !voiceReplyEnabled;
                    setVoiceReplyEnabled(next);
                    if (!next) stopAudioPlayback();
                  }}
                  aria-label={voiceReplyEnabled ? 'Mute voice replies' : 'Enable voice replies'}
                  title={voiceReplyEnabled ? 'Voice replies ON' : 'Voice replies OFF'}
                  className={`rounded-lg p-1.5 transition ${
                    voiceReplyEnabled
                      ? 'bg-white/20 text-white hover:bg-white/30'
                      : 'text-white/65 hover:bg-white/15'
                  }`}
                >
                  {voiceReplyEnabled ? (
                    <Volume2 className="h-4 w-4" />
                  ) : (
                    <VolumeX className="h-4 w-4" />
                  )}
                </button>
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
                    {msg.role === 'model' ? (
                      <>
                        {renderFormattedLines(msg.text)}
                        <div className="mt-1.5 flex items-center justify-end">
                          <button
                            type="button"
                            onClick={() => playReplyAudio(msg.id, msg.text, msg.audioBase64)}
                            aria-label={
                              playingMessageId === msg.id ? 'Stop voice playback' : 'Listen to reply'
                            }
                            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold text-blue-600 transition hover:bg-blue-50 dark:text-cyan-400 dark:hover:bg-white/10"
                          >
                            {playingMessageId === msg.id ? (
                              <>
                                <Square className="h-2.5 w-2.5 fill-current" />
                                Stop
                              </>
                            ) : (
                              <>
                                <Volume2 className="h-3 w-3" />
                                Listen
                              </>
                            )}
                          </button>
                        </div>
                      </>
                    ) : (
                      <span className="flex items-center gap-1.5">
                        {msg.isVoice && <Mic className="h-3 w-3 shrink-0 opacity-85" />}
                        <span>{msg.text}</span>
                      </span>
                    )}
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

            {voiceError && (
              <div className="flex items-center justify-between gap-2 border-t border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-medium text-rose-700 dark:border-rose-500/20 dark:bg-rose-950/40 dark:text-rose-300">
                <span>{voiceError}</span>
                <button
                  type="button"
                  onClick={() => setVoiceError(null)}
                  aria-label="Dismiss voice error"
                  className="rounded p-0.5 hover:bg-rose-200/50 dark:hover:bg-rose-500/20"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}

            {/* Composer */}
            {recording ? (
              <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-rose-50/70 p-2.5 dark:border-white/10 dark:bg-rose-950/20">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-3 w-3">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-500 opacity-75" />
                    <span className="relative inline-flex h-3 w-3 rounded-full bg-rose-600" />
                  </span>
                  <span className="text-xs font-bold text-rose-700 dark:text-rose-300">
                    Listening... 0:{String(recordSeconds).padStart(2, '0')}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={cancelVoiceRecording}
                    aria-label="Cancel voice recording"
                    className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:bg-[#0E172A] dark:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" />
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={stopVoiceRecording}
                    aria-label="Send voice message"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-rose-600 px-3 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send Voice
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className="flex items-center gap-2 border-t border-slate-200 bg-white p-2.5 dark:border-white/10 dark:bg-[#0B1221]"
              >
                <button
                  type="button"
                  onClick={startVoiceRecording}
                  disabled={sending}
                  aria-label="Speak your question"
                  title="Tap to speak"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-blue-500 hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50 dark:border-white/15 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:border-cyan-400 dark:hover:text-cyan-300"
                >
                  <Mic className="h-4 w-4" />
                </button>
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type or tap mic to speak..."
                  disabled={sending}
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-white/[0.04] dark:text-white"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  aria-label="Send message"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white transition hover:bg-blue-700 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
