'use client';

import { ArrowUpRight, Mail, MessageSquare, ShieldCheck } from 'lucide-react';
import Link from 'next/link';

interface FooterProps {
  subscribersCount?: string;
  totalViews?: string;
  mentoredCount?: string;
  supportWhatsapp?: string;
  supportEmail?: string;
  youtubeUrl: string;
  instagramUrl: string;
  facebookUrl: string;
  linkedinUrl: string;
}

export function Footer({
  subscribersCount = '14,000+',
  totalViews = '6 Lakh+',
  mentoredCount = '5,000+',
  supportWhatsapp = '+91 94163 41454',
  supportEmail = 'support@collegeinfo.app',
  youtubeUrl,
  instagramUrl,
  facebookUrl,
  linkedinUrl,
}: FooterProps) {
  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-[#040711] dark:text-slate-400">
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-12 sm:px-6 sm:pb-20 lg:px-8 lg:pb-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <div className="flex items-center gap-3">
              <img
                src="/images/college-info-logo.webp"
                alt="College Info Logo"
                className="h-11 w-11 rounded-xl border border-slate-200 bg-black object-cover shadow-sm dark:border-white/15"
              />
              <div>
                <span className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  College<span className="text-blue-600 dark:text-cyan-400">Info</span>
                </span>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {mentoredCount} Mentored • {totalViews} Views • {subscribersCount} Subs
                </p>
              </div>
            </div>
            <p className="mt-4 max-w-sm text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              5+ years of data-backed engineering admission counseling helping Class 12 &
              JEE aspirants reach their dream IITs, NITs, IIITs, DTU, NSUT, and state
              government colleges.
            </p>
          </div>

          {/* Quick Links (Multi-Route) */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
              Platform Routes
            </h4>
            <ul className="mt-3.5 space-y-2.5 text-xs font-medium">
              <li>
                <Link href="/" className="hover:text-blue-600 dark:hover:text-cyan-400">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/courses" className="hover:text-blue-600 dark:hover:text-cyan-400">
                  Counseling Plans
                </Link>
              </li>
              <li>
                <Link href="/counselings" className="hover:text-blue-600 dark:hover:text-cyan-400">
                  Counseling Boards
                </Link>
              </li>
              <li>
                <Link href="/simulator" className="hover:text-blue-600 dark:hover:text-cyan-400">
                  Rank Simulator
                </Link>
              </li>
              <li>
                <Link href="/videos" className="hover:text-blue-600 dark:hover:text-cyan-400">
                  YouTube & Reels
                </Link>
              </li>
              <li>
                <a
                  href="/college-info.apk?v=1.0.10"
                  download="college-info-v1.0.10.apk"
                  className="font-bold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
                >
                  Download Android App
                </a>
              </li>
            </ul>
          </div>

          {/* Covered Boards */}
          <div className="lg:col-span-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
              Counselings Covered
            </h4>
            <ul className="mt-3.5 grid grid-cols-2 gap-2 text-xs font-medium">
              <li>
                <Link href="/simulator" className="hover:text-blue-600 dark:hover:text-cyan-400">
                  JoSAA (IIT / NIT)
                </Link>
              </li>
              <li>
                <Link href="/simulator" className="hover:text-blue-600 dark:hover:text-cyan-400">
                  CSAB Special
                </Link>
              </li>
              <li>
                <Link href="/simulator" className="hover:text-blue-600 dark:hover:text-cyan-400">
                  AKTU (UPTAC)
                </Link>
              </li>
              <li>
                <Link href="/simulator" className="hover:text-blue-600 dark:hover:text-cyan-400">
                  WBJEE &amp; REAP
                </Link>
              </li>
              <li>
                <Link href="/counselings" className="hover:text-blue-600 dark:hover:text-cyan-400">
                  JAC Delhi
                </Link>
              </li>
              <li>
                <Link href="/counselings" className="hover:text-blue-600 dark:hover:text-cyan-400">
                  JAC Chandigarh
                </Link>
              </li>
              <li>
                <Link href="/counselings" className="hover:text-blue-600 dark:hover:text-cyan-400">
                  IPU (GGSIPU)
                </Link>
              </li>
              <li>
                <Link href="/counselings" className="hover:text-blue-600 dark:hover:text-cyan-400">
                  MPDTE
                </Link>
              </li>
              <li>
                <Link href="/counselings" className="hover:text-blue-600 dark:hover:text-cyan-400">
                  HSTES Haryana
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Socials */}
          <div className="lg:col-span-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
              Connect & Support
            </h4>
            <div className="mt-3.5 space-y-2 text-xs">
              <p className="flex items-center gap-2">
                <MessageSquare className="h-3.5 w-3.5 text-emerald-500" />
                <span>{supportWhatsapp}</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
                <span>{supportEmail}</span>
              </p>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {[
                { label: 'YouTube', href: youtubeUrl },
                { label: 'Instagram', href: instagramUrl },
                { label: 'Facebook', href: facebookUrl },
                { label: 'LinkedIn', href: linkedinUrl },
              ].map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-blue-400 hover:text-blue-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:border-cyan-400/50 dark:hover:text-cyan-300"
                >
                  {s.label}
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs dark:border-white/10 sm:flex-row sm:pr-16 lg:pr-0">
          <p>
            © 2026 <strong className="text-slate-900 dark:text-white">College Info</strong>. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <Link href="/terms" className="inline-flex min-h-[36px] items-center hover:text-blue-600 dark:hover:text-cyan-400">
              Terms
            </Link>
            <Link href="/privacy" className="inline-flex min-h-[36px] items-center hover:text-blue-600 dark:hover:text-cyan-400">
              Privacy
            </Link>
            <Link href="/refund-policy" className="inline-flex min-h-[36px] items-center hover:text-blue-600 dark:hover:text-cyan-400">
              Refund Policy
            </Link>
            <Link href="/contact" className="inline-flex min-h-[36px] items-center hover:text-blue-600 dark:hover:text-cyan-400">
              Contact
            </Link>
            <span className="inline-flex min-h-[36px] items-center font-semibold text-emerald-600 dark:text-emerald-400">
              Razorpay Secured
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
