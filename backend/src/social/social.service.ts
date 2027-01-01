import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export interface YouTubeVideoItem {
  videoId: string;
  title: string;
  publishedAt: string;
  views: number;
  thumbnailUrl: string;
  url: string;
  isShort: boolean;
}

interface CachedFeed {
  fetchedAt: number;
  videos: YouTubeVideoItem[];
  liveChannelViews: string | null;
  liveVideoCount: string | null;
  liveSubscribers: string | null;
}

const FALLBACK_VIDEOS: YouTubeVideoItem[] = [
  {
    videoId: 'mZiNWe8mdao',
    title: 'HBTU Kanpur Honest Review | Fees, Cutoff, Placements, Ranking',
    publishedAt: '2025-05-15',
    views: 802,
    thumbnailUrl: 'https://i.ytimg.com/vi/mZiNWe8mdao/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=mZiNWe8mdao',
    isShort: false,
  },
  {
    videoId: 'lh6Pr7U-b2s',
    title: 'Top Govt Colleges in UP at 10 Lakh Rank | UPTAC Counselling',
    publishedAt: '2025-05-31',
    views: 244,
    thumbnailUrl: 'https://i.ytimg.com/vi/lh6Pr7U-b2s/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=lh6Pr7U-b2s',
    isShort: false,
  },
  {
    videoId: 'IUlBSK18YEI',
    title: 'MMMUT Gorakhpur Honest Review | Fees, Cutoff, Placement',
    publishedAt: '2025-05-16',
    views: 209,
    thumbnailUrl: 'https://i.ytimg.com/vi/IUlBSK18YEI/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=IUlBSK18YEI',
    isShort: false,
  },
  {
    videoId: 'WNr4nxLXo9k',
    title: 'JEE Main 2027 Cutoff | Category Wise Expected Cutoff #shorts',
    publishedAt: '2026-12-20',
    views: 187,
    thumbnailUrl: 'https://i.ytimg.com/vi/WNr4nxLXo9k/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=WNr4nxLXo9k',
    isShort: true,
  },
  {
    videoId: 'qj7vdQRncIQ',
    title: 'JEE Main 2027 NIT Marks & Category Wise Cutoff #shorts',
    publishedAt: '2026-12-25',
    views: 86,
    thumbnailUrl: 'https://i.ytimg.com/vi/qj7vdQRncIQ/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=qj7vdQRncIQ',
    isShort: true,
  },
];

@Injectable()
export class SocialService {
  private cache: CachedFeed | null = null;
  private readonly CACHE_TTL_MS = 15 * 60 * 1000;

  constructor(private readonly prisma: PrismaService) {}

  private decodeXml(str: string): string {
    return str
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
  }

  private async fetchLiveYouTube(channelId: string): Promise<CachedFeed> {
    if (this.cache && Date.now() - this.cache.fetchedAt < this.CACHE_TTL_MS) {
      return this.cache;
    }

    let videos: YouTubeVideoItem[] = FALLBACK_VIDEOS;
    let liveChannelViews: string | null = null;
    let liveVideoCount: string | null = null;
    let liveSubscribers: string | null = null;

    try {
      const rssRes = await fetch(
        `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`,
        { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(6000) },
      );
      if (rssRes.ok) {
        const xml = await rssRes.text();
        const entryBlocks = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];
        const parsed: YouTubeVideoItem[] = [];

        for (const block of entryBlocks) {
          const videoId = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1];
          const rawTitle = block.match(/<title>([^<]+)<\/title>/)?.[1];
          const published = block.match(/<published>([^<]+)<\/published>/)?.[1] ?? '';
          const viewsStr = block.match(/views="(\d+)"/)?.[1] ?? '0';
          if (!videoId || !rawTitle) continue;
          const title = this.decodeXml(rawTitle);
          parsed.push({
            videoId,
            title,
            publishedAt: published.slice(0, 10),
            views: Number(viewsStr) || 0,
            thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            url: `https://www.youtube.com/watch?v=${videoId}`,
            isShort: title.toLowerCase().includes('#shorts'),
          });
        }

        if (parsed.length > 0) {
          videos = parsed;
        }
      }
    } catch {
      // keep fallback videos if offline or timed out
    }

    try {
      const aboutRes = await fetch('https://www.youtube.com/@collegeinfo77/about', {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(5000),
      });
      if (aboutRes.ok) {
        const html = await aboutRes.text();
        liveChannelViews = html.match(/([\d,]+\s+views)/i)?.[1] ?? null;
        liveVideoCount = html.match(/([\d,]+\s+videos)/i)?.[1] ?? null;
        const subMatch = html.match(
          /"subscriberCountText"[^}]*?"(?:simpleText|label)"\s*:\s*"([\d.,]+[KMB]?\s+subscribers)"/i,
        );
        const rawSub = subMatch?.[1] ?? null;
        // Guard against stray low numbers if YouTube HTML format shifts
        if (
          rawSub &&
          (/[\d.,]+\s*[KMB]\b/i.test(rawSub) ||
            Number(rawSub.replace(/[^\d]/g, '')) >= 1000)
        ) {
          liveSubscribers = rawSub;
        }
      }
    } catch {
      // ignore if about fetch times out
    }

    this.cache = {
      fetchedAt: Date.now(),
      videos,
      liveChannelViews,
      liveVideoCount,
      liveSubscribers,
    };
    return this.cache;
  }

  async getPublicFeed() {
    const settingsRows = await this.prisma.siteSetting.findMany();
    const settings = Object.fromEntries(settingsRows.map((s) => [s.key, s.value]));
    const channelId = settings.youtube_channel_id ?? 'UCoUXa2TbTmeqAheipvbSoQg';

    const [yt, highlights] = await Promise.all([
      this.fetchLiveYouTube(channelId),
      this.prisma.socialHighlight.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      }),
    ]);

    const latestVideos = yt.videos.slice(0, 8);
    const topViewedVideos = [...yt.videos]
      .sort((a, b) => b.views - a.views)
      .slice(0, 8);

    const formattedLiveSubs = yt.liveSubscribers
      ? yt.liveSubscribers.replace(/\s*subscribers$/i, '').trim() + '+'
      : null;

    return {
      stats: {
        subscribers: formattedLiveSubs ?? settings.subscribers_count ?? '14,000+',
        totalViews: settings.total_views ?? '6 Lakh+',
        mentoredStudents: settings.mentored_count ?? '5,000+',
        videoCount: yt.liveVideoCount ?? '162+ videos',
        liveYoutubeSubscribers: yt.liveSubscribers,
        liveYoutubeViews: yt.liveChannelViews,
        yearsExperience: settings.years_experience ?? '5+ Years',
      },
      latestVideos,
      topViewedVideos,
      highlights,
    };
  }

  findAllAdmin() {
    return this.prisma.socialHighlight.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  createHighlight(data: {
    platform: string;
    title: string;
    subtitle?: string;
    url: string;
    metricLabel?: string;
  }) {
    this.cache = null;
    return this.prisma.socialHighlight.create({
      data: {
        platform: data.platform,
        title: data.title,
        subtitle: data.subtitle ?? null,
        url: data.url,
        metricLabel: data.metricLabel ?? null,
      },
    });
  }

  async removeHighlight(id: string) {
    const existing = await this.prisma.socialHighlight.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Social highlight not found');
    return this.prisma.socialHighlight.delete({ where: { id } });
  }
}
