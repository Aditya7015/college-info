'use client';

import { apiFetch } from '@/lib/api';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  ExternalLink,
  Mail,
  MessageSquare,
  PhoneCall,
  Send,
} from 'lucide-react';
import { useState } from 'react';

interface LeadSectionProps {
  supportWhatsapp?: string;
  supportEmail?: string;
  youtubeUrl?: string;
  instagramUrl?: string;
  facebookUrl?: string;
  linkedinUrl?: string;
}

export function LeadSection({
  supportWhatsapp = '+91 94163 41454',
  supportEmail = 'support@collegeinfo.app',
  youtubeUrl = 'https://www.youtube.com/@collegeinfo77',
  instagramUrl = 'https://www.instagram.com/collegeinfo7/',
  facebookUrl = 'https://www.facebook.com/collegeinfo77/',
  linkedinUrl = 'https://www.linkedin.com/company/college-info7',
}: LeadSectionProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [examRank, setExamRank] = useState('');
  const [targetCounseling, setTargetCounseling] = useState('JoSAA + CSAB');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await apiFetch('/leads', {
        method: 'POST',
        body: JSON.stringify({
          name,
          phone,
          examRank,
          targetCounseling,
          message,
        }),
      });
      setSubmitted(true);
    } finally {
      setLoading(false);
    }
  };

  const socials = [
    { label: 'YouTube', href: youtubeUrl, badge: 'bg-red-500/10 text-red-600 border-red-200 dark:border-red-500/30 dark:text-red-300' },
    { label: 'Instagram', href: instagramUrl, badge: 'bg-pink-500/10 text-pink-600 border-pink-200 dark:border-pink-500/30 dark:text-pink-300' },
    { label: 'Facebook', href: facebookUrl, badge: 'bg-blue-500/10 text-blue-600 border-blue-200 dark:border-blue-500/30 dark:text-blue-300' },
    { label: 'LinkedIn', href: linkedinUrl, badge: 'bg-sky-500/10 text-sky-700 border-sky-200 dark:border-sky-500/30 dark:text-sky-300' },
  ];

  return (
    <section
      id="consultation"
      className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8"
    >
      <div className="grid gap-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#0B1221] sm:p-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-cyan-400">
            <PhoneCall className="h-4 w-4" />
            Free Counseling Callback
          </span>
          <h2 className="font-display mt-2 text-3xl font-bold text-slate-900 dark:text-white">
            Confused Between JoSAA, CSAB & State Rounds?
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Drop your rank and target board. Our counseling team will help you pick the
            right plan before locking deadlines close.
          </p>

          <div className="mt-6 space-y-3 text-sm text-slate-700 dark:text-slate-300">
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-white/10 dark:bg-white/[0.03]">
              <MessageSquare className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
              <span>WhatsApp Support: {supportWhatsapp}</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-white/10 dark:bg-white/[0.03]">
              <Mail className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
              <span>Email: {supportEmail}</span>
            </div>
          </div>

          <div className="mt-6">
            <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Follow College Info Official Channels
            </p>
            <div className="flex flex-wrap gap-2">
              {socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition hover:scale-105 ${s.badge}`}
                >
                  <span>{s.label}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          {submitted ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex h-full flex-col items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-8 text-center"
            >
              <CheckCircle2 className="h-12 w-12 text-emerald-500 dark:text-emerald-400" />
              <h3 className="font-display mt-3 text-xl font-bold text-slate-900 dark:text-white">
                Callback Request Received!
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                We have logged your details for {targetCounseling}. Expect a response
                shortly.
              </p>
              <button
                onClick={() => {
                  setSubmitted(false);
                  setName('');
                  setPhone('');
                  setMessage('');
                }}
                className="mt-5 rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
              >
                Submit Another Query
              </button>
            </motion.div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-white/10 dark:bg-white/[0.02] sm:grid-cols-2"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Student Name *
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-black/30 dark:text-white dark:focus:border-cyan-400"
                  placeholder="Your name"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Phone / WhatsApp *
                </label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-black/30 dark:text-white dark:focus:border-cyan-400"
                  placeholder="10-digit mobile"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  JEE Main Rank
                </label>
                <input
                  value={examRank}
                  onChange={(e) => setExamRank(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-black/30 dark:text-white dark:focus:border-cyan-400"
                  placeholder="e.g. 52000"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Target Counseling
                </label>
                <select
                  value={targetCounseling}
                  onChange={(e) => setTargetCounseling(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#090F1D] dark:text-white dark:focus:border-cyan-400"
                >
                  <option>JoSAA + CSAB</option>
                  <option>AKTU (UPTAC)</option>
                  <option>JAC Delhi</option>
                  <option>JAC Chandigarh</option>
                  <option>IPU (GGSIPU)</option>
                  <option>MPDTE</option>
                  <option>HSTES Haryana</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Question / Preferred Branch
                </label>
                <textarea
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-black/30 dark:text-white dark:focus:border-cyan-400"
                  placeholder="e.g. Looking for CSE/ECE options in NITs or DTU"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  disabled={loading}
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/25 transition hover:brightness-110 disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  {loading ? 'Sending...' : 'Request Free Counseling Callback'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
