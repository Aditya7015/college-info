'use client';

import { SocialFeedResponse, YouTubeVideoItem } from '@/lib/api';
import {
  ArrowUpRight,
  Clock,
  Eye,
  Pause,
  Play,
  Sparkles,
  TrendingUp,
  Tv,
  X,
} from 'lucide-react';
import { useState } from 'react';

interface SocialVideoShowcaseProps {
  feed: SocialFeedResponse | null;
  loading?: boolean;
  youtubeUrl: string;
  instagramUrl: string;
  linkedinUrl: string;
}

export function SocialVideoShowcase({
  feed,
  loading = false,
  youtubeUrl,
  instagramUrl,
  linkedinUrl,
}: SocialVideoShowcaseProps) {
  const [tab, setTab] = useState<'latest' | 'top' | 'social'>('latest');
  const [paused, setPaused] = useState(false);
  const [activeVideo, setActiveVideo] = useState<YouTubeVideoItem | null>(null);

  if (!feed) {
    if (!loading) return null;
    return (
      <section
        id="videos"
        aria-busy="true"
        aria-label="Loading channel videos"
        className="min-h-[520px] border-b border-slate-200/80 bg-[#F8F9FC] py-12 dark:border-white/10 dark:bg-[#060B18]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="h-4 w-44 animate-pulse rounded bg-slate-200 dark:bg-white/10" />
          <div className="mt-3 h-8 w-80 max-w-full animate-pulse rounded bg-slate-200 dark:bg-white/10" />
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 dark:border-white/10 dark:bg-[#0B1221]"
              >
                <div className="aspect-video w-full animate-pulse rounded-xl bg-slate-200 dark:bg-white/10" />
                <div className="mt-3 h-4 w-5/6 animate-pulse rounded bg-slate-200 dark:bg-white/10" />
                <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-slate-200 dark:bg-white/10" />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const videos = tab === 'top' ? feed.topViewedVideos : feed.latestVideos;

  return (
    <section
      id="videos"
      className="overflow-hidden border-b border-slate-200/80 bg-[#F8F9FC] py-12 dark:border-white/10 dark:bg-[#060B18]"
    >
      <div className="mx-auto mb-7 flex max-w-7xl flex-wrap items-end justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-red-600 dark:text-red-400">
            <Tv className="h-4 w-4" />
            Live Channel & Social Feed
          </span>
          <h2 className="font-display mt-1.5 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            Watch Latest & Most Viewed Counseling Videos
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Synced directly from{' '}
            <a
              href={youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-red-600 hover:underline dark:text-red-400"
            >
              @collegeinfo77
            </a>{' '}
            ({feed.stats.totalViews} views across YouTube & socials •{' '}
            {feed.stats.mentoredStudents ?? '5,000+'} mentored • {feed.stats.videoCount})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
            {[
              { id: 'latest', label: 'Latest Videos' },
              { id: 'top', label: 'Most Viewed' },
              { id: 'social', label: 'Instagram & LinkedIn' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id as typeof tab)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  tab === item.id
                    ? 'bg-blue-600 text-white shadow dark:bg-cyan-500 dark:text-slate-950'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setPaused((p) => !p)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {paused ? 'Play' : 'Pause'}
          </button>
        </div>
      </div>

      {/* Lightweight GPU Scrolling Video Strip */}
      {tab !== 'social' ? (
        <div className="marquee-track relative flex overflow-hidden">
          <div
            style={{ animationPlayState: paused ? 'paused' : 'running' }}
            className="animate-marquee-left flex shrink-0 gap-4 pr-4 will-change-transform"
          >
            {[...videos, ...videos].map((video, idx) => (
              <button
                key={`${tab}-${video.videoId}-${idx}`}
                onClick={() => setActiveVideo(video)}
                className="group w-72 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg dark:border-white/10 dark:bg-[#0B1221] sm:w-80"
              >
                <div className="relative h-40 overflow-hidden bg-slate-900">
                  <img
                    src={video.thumbnailUrl}
                    alt={video.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                  <div className="absolute left-3 top-3 flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur">
                      <Eye className="h-3 w-3 text-cyan-400" />
                      {video.views.toLocaleString('en-IN')} views
                    </span>
                    {video.isShort && (
                      <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                        SHORTS
                      </span>
                    )}
                  </div>

                  <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-red-600 text-white shadow-lg transition group-hover:scale-110">
                    <Play className="h-4 w-4 fill-current" />
                  </span>
                </div>

                <div className="p-4">
                  <h3 className="line-clamp-2 text-xs font-bold leading-snug text-slate-900 dark:text-white">
                    {video.title}
                  </h3>
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {video.publishedAt}
                    </span>
                    <span className="font-bold text-blue-600 dark:text-cyan-400">
                      Watch Now →
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="mx-auto grid max-w-7xl gap-4 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          {feed.highlights.map((item) => {
            const isIg = item.platform === 'INSTAGRAM';
            return (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md dark:border-white/10 dark:bg-[#0B1221]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                        isIg
                          ? 'bg-pink-500/15 text-pink-600 dark:text-pink-300'
                          : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                      }`}
                    >
                      {item.platform}
                    </span>
                    {item.metricLabel && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                        <TrendingUp className="h-3 w-3" />
                        {item.metricLabel}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  {item.subtitle && (
                    <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                      {item.subtitle}
                    </p>
                  )}
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-blue-600 group-hover:underline dark:text-cyan-400">
                  Open on {isIg ? 'Instagram' : 'LinkedIn'}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </a>
            );
          })}
        </div>
      )}

      {/* Quick Social Channel Strip */}
      <div className="mx-auto mt-6 flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
          <Sparkles className="h-4 w-4 text-amber-500" />
          <span>
            Follow daily cutoffs & reels on{' '}
            <strong className="text-slate-900 dark:text-white">Instagram (@collegeinfo7)</strong>{' '}
            and{' '}
            <strong className="text-slate-900 dark:text-white">LinkedIn (College Info)</strong>.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-pink-200 bg-pink-50 px-3 py-1.5 text-xs font-bold text-pink-700 hover:bg-pink-100 dark:border-pink-500/30 dark:bg-pink-500/10 dark:text-pink-300"
          >
            Instagram Reels ↗
          </a>
          <a
            href={linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 hover:bg-sky-100 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300"
          >
            LinkedIn Updates ↗
          </a>
        </div>
      </div>

      {/* Lightweight In-Page YouTube Embed Modal (loads iframe only on click) */}
      {activeVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-3xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-white/15 dark:bg-[#0B1221]">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-white/10">
              <div className="min-w-0 pr-4">
                <h3 className="truncate font-display text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                  {activeVideo.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeVideo.views.toLocaleString('en-IN')} views • Published{' '}
                  {activeVideo.publishedAt}
                </p>
              </div>
              <button
                onClick={() => setActiveVideo(null)}
                className="rounded-full bg-slate-100 p-2 text-slate-700 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="aspect-video w-full bg-black">
              <iframe
                src={`https://www.youtube.com/embed/${activeVideo.videoId}?autoplay=1`}
                title={activeVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
