import { Injectable, Logger } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { CacheService } from '../common/cache.service.js';
import { CounselingBoard, PredictorService } from '../predictor/predictor.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

export interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

export interface ChatProfileInput {
  rank?: number;
  category?: string;
  homeState?: string;
  counseling?: string;
}

export interface PredictorInsightsInput {
  rank: number;
  category?: string;
  homeState?: string;
  counseling?: string;
  round?: number;
}

export interface CollegeMatchCard {
  id: string;
  counseling: string;
  institute: string;
  program: string;
  quota: string;
  round: number;
  closingRank: number;
  chance: 'Safe' | 'Moderate' | 'Ambitious';
}

export interface SuggestedCourse {
  slug: string;
  title: string;
  priceInr: number;
  originalPriceInr: number;
  badge: string | null;
}

interface CourseRow {
  slug: string;
  title: string;
  subtitle: string;
  priceInr: number;
  originalPriceInr: number;
  badge: string | null;
  isFeatured: boolean;
}

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    private readonly predictor: PredictorService,
  ) {}

  private async resolveGeminiKey(): Promise<string> {
    if (process.env.GEMINI_API_KEY?.trim()) {
      return process.env.GEMINI_API_KEY.trim();
    }
    const row = await this.prisma.siteSetting.findUnique({
      where: { key: 'gemini_api_key' },
    });
    return row?.value?.trim() ?? '';
  }

  async getStatus() {
    const geminiKey = await this.resolveGeminiKey();
    const groqKey = process.env.GROQ_API_KEY?.trim() ?? '';
    const cerebrasKey = process.env.CEREBRAS_API_KEY?.trim() ?? '';
    const active = Boolean(groqKey || cerebrasKey || geminiKey);
    return {
      geminiEnabled: active,
      model: groqKey
        ? 'groq-oss-120b'
        : cerebrasKey
          ? 'cerebras-qwen-27b'
          : geminiKey
            ? 'gemini-3.5-flash-lite'
            : 'college-info-advisor',
    };
  }

  async diagnose() {
    const apiKey = await this.resolveGeminiKey();
    if (!apiKey) {
      return { configured: false, attempts: [] };
    }
    const models = [
      'gemini-3.5-flash-lite',
      'gemini-3-flash-preview',
      'gemini-2.5-flash',
      'gemini-2.0-flash',
    ];
    const attempts: Array<{ endpoint: string; status: number | string; detail: string }> = [];

    for (const model of models) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          signal: AbortSignal.timeout(12000),
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: 'Reply with OK' }] }],
          }),
        });
        const body = await res.text();
        attempts.push({
          endpoint: model,
          status: res.status,
          detail: body.slice(0, 260),
        });
        if (res.ok) break;
      } catch (err) {
        attempts.push({
          endpoint: model,
          status: 'ERR',
          detail: err instanceof Error ? err.message : String(err),
        });
      }
    }

    return {
      configured: true,
      keyPrefix: `${apiKey.slice(0, 5)}...${apiKey.slice(-4)}`,
      attempts,
    };
  }

  private pickRelevantCourses(
    message: string,
    courses: CourseRow[],
  ): SuggestedCourse[] {
    const q = message.toLowerCase();
    const matched = courses.filter((c) => {
      const slug = c.slug.toLowerCase();
      if (q.includes('josaa') && slug.includes('josaa')) return true;
      if (q.includes('csab') && slug.includes('csab')) return true;
      if ((q.includes('jac delhi') || q.includes('dtu') || q.includes('nsut')) && slug.includes('jac-delhi')) return true;
      if ((q.includes('ipu') || q.includes('ggsipu') || q.includes('mait') || q.includes('usict')) && slug.includes('ipu')) return true;
      if ((q.includes('aktu') || q.includes('uptac') || q.includes('iet')) && slug.includes('aktu')) return true;
      if ((q.includes('chandigarh') || q.includes('uiet')) && slug.includes('chandigarh')) return true;
      if ((q.includes('mpdte') || q.includes('sgsits') || q.includes('mp ')) && slug.includes('mpdte')) return true;
      if ((q.includes('hstes') || q.includes('haryana') || q.includes('ymca')) && slug.includes('hstes')) return true;
      if ((q.includes('wbjee') || q.includes('west bengal')) && slug.includes('wbjee')) return true;
      if ((q.includes('reap') || q.includes('rajasthan')) && slug.includes('reap')) return true;
      return false;
    });

    const pool =
      matched.length > 0
        ? matched
        : courses.filter((c) => c.isFeatured).slice(0, 2);
    const fallback = pool.length > 0 ? pool : courses.slice(0, 2);

    return fallback.slice(0, 3).map((c) => ({
      slug: c.slug,
      title: c.title,
      priceInr: c.priceInr,
      originalPriceInr: c.originalPriceInr,
      badge: c.badge,
    }));
  }

  private deriveRankBasedCounseling(
    rank: number | null,
    homeState: string | undefined,
    matches: CollegeMatchCard[],
    combinedText: string,
    courses: CourseRow[],
  ): { recommendedBoards: string[]; suggestedCourses: SuggestedCourse[] } {
    if (!rank) {
      return {
        recommendedBoards: [],
        suggestedCourses: this.pickRelevantCourses(combinedText, courses),
      };
    }

    const boardTags = new Set<string>();
    const state = (homeState ?? '').toLowerCase();

    if (rank <= 25000) {
      boardTags.add('JoSAA');
      boardTags.add('CSAB');
    } else if (rank <= 160000) {
      boardTags.add('CSAB');
      boardTags.add('JoSAA');
    } else {
      boardTags.add('CSAB');
    }

    if (state.includes('delhi')) {
      boardTags.add('JAC Delhi');
      boardTags.add('IPU');
    } else if (state.includes('uttar pradesh') || state === 'up') {
      boardTags.add('AKTU');
    } else if (state.includes('madhya pradesh') || state === 'mp') {
      boardTags.add('MPDTE');
    } else if (state.includes('haryana')) {
      boardTags.add('HSTES');
    } else if (state.includes('chandigarh') || state.includes('punjab')) {
      boardTags.add('JAC Chandigarh');
    } else if (state.includes('west bengal')) {
      boardTags.add('WBJEE');
    } else if (state.includes('rajasthan')) {
      boardTags.add('REAP');
    } else if (rank > 50000) {
      boardTags.add('IPU');
      boardTags.add('AKTU');
    }

    for (const m of matches.slice(0, 6)) {
      const label = m.counseling.replace(/_/g, ' ');
      if (label) boardTags.add(label);
    }

    const recommendedBoards = Array.from(boardTags).slice(0, 4);

    // Score courses strictly by rank tier, home state, and live matched boards
    const scored = courses.map((c) => {
      const slug = c.slug.toLowerCase();
      let score = c.isFeatured ? 1 : 0;
      if (rank >= 20000 && rank <= 170000 && slug.includes('josaa') && slug.includes('csab')) score += 8;
      else if (rank < 20000 && slug.includes('josaa')) score += 7;
      else if (rank > 170000 && slug.includes('csab')) score += 5;

      if (state.includes('delhi') && (slug.includes('jac-delhi') || slug.includes('ipu'))) score += 8;
      if ((state.includes('uttar pradesh') || state === 'up') && slug.includes('aktu')) score += 8;
      if ((state.includes('madhya pradesh') || state === 'mp') && slug.includes('mpdte')) score += 8;
      if (state.includes('haryana') && slug.includes('hstes')) score += 8;
      if (state.includes('chandigarh') && slug.includes('chandigarh')) score += 8;
      if (state.includes('west bengal') && slug.includes('wbjee')) score += 8;
      if (state.includes('rajasthan') && slug.includes('reap')) score += 8;

      for (const b of recommendedBoards) {
        const key = b.toLowerCase().replace(/\s+/g, '-');
        if (slug.includes(key) || slug.includes(b.toLowerCase().split(' ')[0])) {
          score += 3;
        }
      }
      if (slug.includes('combo') || slug.includes('all')) score += 2;
      return { course: c, score };
    });

    scored.sort((a, b) => b.score - a.score);
    const suggestedCourses = scored.slice(0, 2).map(({ course: c }) => ({
      slug: c.slug,
      title: c.title,
      priceInr: c.priceInr,
      originalPriceInr: c.originalPriceInr,
      badge: c.badge,
    }));

    return { recommendedBoards, suggestedCourses };
  }

  private async runAiProviders(
    systemPrompt: string,
    history: ChatTurn[],
    userMessage: string,
    geminiKey: string,
  ): Promise<string | null> {
    const groqKey = process.env.GROQ_API_KEY?.trim() ?? '';
    const cerebrasKey = process.env.CEREBRAS_API_KEY?.trim() ?? '';
    if (!groqKey && !cerebrasKey && !geminiKey) return null;

    const isComplex = userMessage.length > 220 || history.length > 2;
    const providers: Array<() => Promise<string | null>> = isComplex
      ? [
          () =>
            this.callOpenAICompatible(
              'Cerebras',
              'https://api.cerebras.ai/v1/chat/completions',
              cerebrasKey,
              'gpt-oss-120b',
              systemPrompt,
              history,
              userMessage,
            ),
          () =>
            this.callOpenAICompatible(
              'Groq',
              'https://api.groq.com/openai/v1/chat/completions',
              groqKey,
              'openai/gpt-oss-120b',
              systemPrompt,
              history,
              userMessage,
            ),
          () => (geminiKey ? this.callGemini(geminiKey, systemPrompt, history, userMessage) : Promise.resolve(null)),
        ]
      : [
          () =>
            this.callOpenAICompatible(
              'Groq',
              'https://api.groq.com/openai/v1/chat/completions',
              groqKey,
              'openai/gpt-oss-120b',
              systemPrompt,
              history,
              userMessage,
            ),
          () =>
            this.callOpenAICompatible(
              'Cerebras',
              'https://api.cerebras.ai/v1/chat/completions',
              cerebrasKey,
              'qwen-3.8-27b',
              systemPrompt,
              history,
              userMessage,
            ),
          () => (geminiKey ? this.callGemini(geminiKey, systemPrompt, history, userMessage) : Promise.resolve(null)),
        ];

    for (const tryProvider of providers) {
      const aiReply = await tryProvider();
      if (aiReply) return aiReply;
    }
    return null;
  }

  private buildFallbackReply(
    message: string,
    suggested: SuggestedCourse[],
    supportWhatsapp: string,
  ): string {
    const q = message.toLowerCase();

    const rankMatch = q.match(/(\d+(?:\.\d+)?)\s*(k|lakh|lakhs|l)?/);
    if (q.includes('rank') || q.includes('percentile') || q.includes('college')) {
      const rankHint = rankMatch ? rankMatch[0] : 'your JEE Main rank';
      return (
        `For ${rankHint}, the key is combining National rounds (JoSAA + CSAB Special Rounds) with the right State/Delhi counseling so you don't miss CSE/ECE upgrades in later rounds.\n\n` +
        `Recommended next step: preview your options on our Rank Simulator (/simulator) and consider **${suggested[0]?.title ?? 'JoSAA + CSAB Super Combo'} (₹${suggested[0]?.priceInr ?? 1499})** for a verified 100+ college preference sheet & 1-on-1 WhatsApp mentor support (${supportWhatsapp}).`
      );
    }

    if (q.includes('upi') || q.includes('pay') || q.includes('fee') || q.includes('price')) {
      return (
        `We use 0% gateway-fee Direct UPI QR checkout so 100% of your plan fee goes toward counseling with zero platform surcharge.\n\n` +
        `Click **Enroll Now** on any plan, scan the UPI QR or pay to our UPI ID, submit your 12-digit UTR number, and our team verifies and activates your mentor slot within 12–24 hours (WhatsApp: ${supportWhatsapp}).`
      );
    }

    if (q.includes('csab') || q.includes('josaa') || q.includes('freeze') || q.includes('float')) {
      return (
        `**JoSAA** runs Rounds 1–5 for IITs, NITs, IIITs, and GFTIs (using Freeze/Float/Slide). **CSAB Special Rounds** happen right after JoSAA for vacant NIT+ seats—often rescuing students with 25,000–1.5 Lakh+ CRL ranks into stronger branches.\n\n` +
        `If you are targeting NITs/IIITs, **${suggested[0]?.title ?? 'JoSAA + CSAB Super Combo'}** covers both safely so you never risk an earlier allotment.`
      );
    }

    if (
      q.includes('jac') ||
      q.includes('ipu') ||
      q.includes('aktu') ||
      q.includes('mpdte') ||
      q.includes('hstes')
    ) {
      const names = suggested.map((s) => `${s.title} (₹${s.priceInr})`).join(', ');
      return (
        `We cover every major Delhi & State board including JAC Delhi, IPU, AKTU/UPTAC, JAC Chandigarh, MPDTE, and HSTES—with home-state/Delhi quota checklists and spot-round guidance.\n\n` +
        `Top matching plan(s): ${names}.`
      );
    }

    return (
      `Welcome to **College Info** (5,000+ students mentored to dream colleges, 6 Lakh+ views, 5+ years experience)!\n\n` +
      `Tell me your **JEE Main rank/category**, **home state**, or **target colleges**, and I'll suggest the best counseling strategy and matching plan (starting ₹499 with 0% fee UPI).`
    );
  }

  private async callGemini(
    apiKey: string,
    systemInstruction: string,
    history: ChatTurn[],
    userMessage: string,
  ): Promise<string | null> {
    const models = [
      'gemini-3.5-flash-lite',
      'gemini-3-flash-preview',
      'gemini-2.5-flash',
      'gemini-2.0-flash',
    ];
    const contents = [
      ...history.slice(-8).map((turn) => ({
        role: turn.role === 'model' ? 'model' : 'user',
        parts: [{ text: turn.text }],
      })),
      { role: 'user', parts: [{ text: userMessage }] },
    ];

    for (const model of models) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          signal: AbortSignal.timeout(15000),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents,
            generationConfig: {
              temperature: 0.65,
              maxOutputTokens: 2048,
            },
          }),
        });
        if (!res.ok) {
          const errText = await res.text();
          this.logger.warn(
            `Gemini ${model} failed (${res.status}): ${errText.slice(0, 220)}`,
          );
          continue;
        }
        const data = (await res.json()) as {
          candidates?: Array<{
            content?: {
              parts?: Array<{ text?: string; thought?: boolean }>;
            };
          }>;
        };
        const text =
          data.candidates?.[0]?.content?.parts
            ?.filter((p) => !p.thought)
            .map((p) => p.text ?? '')
            .join('')
            .trim() ?? '';
        if (text) return text;
      } catch (err) {
        this.logger.warn(
          `Gemini ${model} exception: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
    return null;
  }

  private extractRankContext(text: string): {
    rank: number | null;
    category: string;
    homeState?: string;
  } {
    const q = text.toLowerCase();
    let rank: number | null = null;
    const lakhMatch = q.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lakhs|lac|l)\b/);
    const kMatch = q.match(/(\d+(?:\.\d+)?)\s*k\b/);
    const numMatch = q.match(/\b(\d{3,7})\b/);
    if (lakhMatch) {
      rank = Math.round(parseFloat(lakhMatch[1]) * 100000);
    } else if (kMatch) {
      rank = Math.round(parseFloat(kMatch[1]) * 1000);
    } else if (numMatch) {
      const n = parseInt(numMatch[1], 10);
      if (n >= 1 && n <= 1500000) rank = n;
    }

    let category = 'OPEN';
    if (q.includes('obc')) category = 'OBC-NCL';
    else if (q.includes('ews')) category = 'EWS';
    else if (/\bsc\b/.test(q)) category = 'SC';
    else if (/\bst\b/.test(q)) category = 'ST';

    const stateList = [
      'Delhi', 'Uttar Pradesh', 'Madhya Pradesh', 'Haryana', 'Rajasthan',
      'West Bengal', 'Chandigarh', 'Maharashtra', 'Bihar', 'Punjab',
    ];
    const homeState = stateList.find((s) => q.includes(s.toLowerCase()));
    return { rank, category, homeState };
  }

  private async callOpenAICompatible(
    providerName: string,
    endpoint: string,
    apiKey: string,
    model: string,
    systemInstruction: string,
    history: ChatTurn[],
    userMessage: string,
  ): Promise<string | null> {
    if (!apiKey) return null;
    const messages = [
      { role: 'system', content: systemInstruction },
      ...history.slice(-8).map((turn) => ({
        role: turn.role === 'model' ? 'assistant' : 'user',
        content: turn.text,
      })),
      { role: 'user', content: userMessage },
    ];
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.65,
          max_tokens: 1024,
        }),
      });
      if (!res.ok) {
        const errText = await res.text();
        this.logger.warn(`${providerName} (${model}) failed (${res.status}): ${errText.slice(0, 220)}`);
        return null;
      }
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = data.choices?.[0]?.message?.content?.trim() ?? '';
      return text || null;
    } catch (err) {
      this.logger.warn(`${providerName} (${model}) exception: ${err instanceof Error ? err.message : String(err)}`);
      return null;
    }
  }

  async reply(
    message: string,
    history: ChatTurn[] = [],
    profile?: ChatProfileInput,
    options?: {
      channel?: 'web' | 'whatsapp';
      studentFirstName?: string;
      enrolledCourseTitle?: string;
      turnCount?: number;
    },
  ) {
    const channel = options?.channel ?? 'web';
    const profileKey = profile
      ? `|r:${profile.rank ?? ''}|c:${profile.category ?? ''}|s:${profile.homeState ?? ''}|b:${profile.counseling ?? ''}`
      : '';
    const normalizedMsg = `${channel}|${message.trim().toLowerCase()}${profileKey.toLowerCase()}`;
    const cacheKey =
      history.length === 0 && normalizedMsg && channel !== 'whatsapp'
        ? `chat:v2:${createHash('sha256').update(normalizedMsg).digest('hex').slice(0, 24)}`
        : null;

    if (cacheKey) {
      const cached = await this.cache.get<{
        reply: string;
        collegeMatches: CollegeMatchCard[];
        recommendedBoards: string[];
        suggestedCourses: SuggestedCourse[];
        detectedProfile: { rank: number | null; category: string; homeState?: string } | null;
        poweredBy: 'agent' | 'advisor';
      }>(cacheKey);
      if (cached) return cached;
    }

    const [courses, platforms, settingsRows, apiKey] = await Promise.all([
      this.prisma.course.findMany({
        where: { isActive: true },
        orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }],
      }),
      this.prisma.counselingPlatform.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
      }),
      this.prisma.siteSetting.findMany(),
      this.resolveGeminiKey(),
    ]);

    const settings = Object.fromEntries(settingsRows.map((s) => [s.key, s.value]));
    const supportWhatsapp = settings.support_whatsapp ?? '+91 98765 43210';
    const supportEmail = settings.support_email ?? 'support@collegeinfo.in';
    const combinedContext = `${history.map((h) => h.text).join(' ')} ${message}`;

    const parsed = this.extractRankContext(combinedContext);
    const rank = profile?.rank ?? parsed.rank;
    const category = profile?.category?.trim() || parsed.category;
    const homeState = profile?.homeState?.trim() || parsed.homeState;
    const counselingBoard = (profile?.counseling?.trim() || 'ALL') as CounselingBoard;

    let collegeMatches: CollegeMatchCard[] = [];
    let cutoffContext = '';

    if (rank) {
      try {
        const pred = await this.predictor.predict({
          counseling: counselingBoard,
          rank,
          category,
          homeState,
          page: 1,
          pageSize: 12,
        });
        const items = (pred as { results?: Array<Record<string, unknown>> }).results ?? [];
        const safe = items.filter((r) => r.chance === 'Safe').slice(0, 2);
        const mod = items.filter((r) => r.chance === 'Moderate').slice(0, 2);
        const amb = items.filter((r) => r.chance === 'Ambitious').slice(0, 2);
        const curated = [...safe, ...mod, ...amb];
        const finalItems = curated.length >= 4 ? curated : items.slice(0, 6);

        collegeMatches = finalItems.map((r, idx) => ({
          id: String(r.id ?? `m-${idx}`),
          counseling: String(r.counseling ?? 'JOSAA'),
          institute: String(r.institute ?? ''),
          program: String(r.program ?? r.academicProgram ?? ''),
          quota: String(r.quota ?? 'AI'),
          round: Number(r.round ?? 1),
          closingRank: Number(r.closingRank ?? 0),
          chance: (r.chance as 'Safe' | 'Moderate' | 'Ambitious') ?? 'Moderate',
        }));

        if (collegeMatches.length > 0) {
          const lines = collegeMatches.map(
            (m) =>
              `- ${m.institute} | ${m.program} (${m.counseling}, ${m.quota}, R${m.round}, Close: ${m.closingRank}, ${m.chance})`,
          );
          cutoffContext = `\n\nVerified Cutoff Matches (Rank: ${rank}, Category: ${category}${homeState ? `, Home State: ${homeState}` : ''}):\n${lines.join('\n')}`;
        }
      } catch (err) {
        this.logger.warn(`Predictor lookup in chat failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    const { recommendedBoards, suggestedCourses } = this.deriveRankBasedCounseling(
      rank,
      homeState,
      collegeMatches,
      combinedContext,
      courses,
    );

    const detectedProfile = rank ? { rank, category, homeState } : null;

    const courseLines = courses
      .map((c) => `- ${c.title} (/courses/${c.slug}): ₹${c.priceInr} — ${c.subtitle}`)
      .join('\n');
    const boardLines = platforms
      .map((p) => `- ${p.name} (${p.shortTag}): ${p.badgeText}`)
      .join('\n');

    const topCourse = suggestedCourses[0] ?? {
      title: 'JoSAA + CSAB Super Combo',
      slug: 'josaa-csab-super-combo',
      priceInr: 1499,
    };

    const systemPrompt =
      channel === 'whatsapp'
        ? `You are a real, warm human senior counselor at College Info chatting one-on-one on WhatsApp${options?.studentFirstName ? ` with ${options.studentFirstName}` : ''}.\n` +
          `NEVER sound like a bot or AI, and NEVER mention Gemini, Groq, Cerebras, or being an AI.\n` +
          `Plans available: ${courseLines}\n` +
          (recommendedBoards.length > 0
            ? `Best-fit boards for this student: ${recommendedBoards.join(', ')}\n`
            : '') +
          `\nSTRICT WHATSAPP HUMAN STYLE:\n` +
          `- Write like a real person texting on WhatsApp: 2 to 4 short, friendly sentences max (under 65 words total). Use 1-2 natural emojis.\n` +
          `- NO section headers, NO markdown ###, NO numbered essays.\n` +
          `- Use the Verified Cutoff Matches below if present, but share ONLY 2 to 3 teaser colleges with their closing ranks — keep the full choice list for paid counseling.\n` +
          `- If rank, category, or home state is still missing, ask just ONE short friendly question.\n` +
          (options?.enrolledCourseTitle
            ? `- Student is ALREADY enrolled in ${options.enrolledCourseTitle} — be extra warm and reassure them our team is preparing their custom choice list.`
            : (options?.turnCount ?? 1) <= 2
              ? `- Build trust first: be genuinely helpful and do NOT push any paid plan yet unless they directly ask about fees/plans.`
              : `- Now gently & naturally invite them to enroll in *${topCourse.title}* (₹${topCourse.priceInr}) at https://collegeinfo.dpdns.org/courses/${topCourse.slug} for customized 1-on-1 choice-filling support.`) +
          cutoffContext
        : `You are the official **College Info Counseling Agent** speaking in first person on behalf of College Info.\n` +
          `NEVER mention Gemini, Google, Groq, Cerebras, or being an AI model.\n` +
          `Brand Proof: 5,000+ students mentored, 6 Lakh+ views, Direct UPI QR (0% fee), WhatsApp ${supportWhatsapp}, email ${supportEmail}.\n\n` +
          `Boards: ${boardLines}\nPlans:\n${courseLines}\n` +
          (recommendedBoards.length > 0
            ? `Priority Boards For This Rank & State: ${recommendedBoards.join(', ')}\nTop Matching Plan: ${suggestedCourses[0]?.title ?? 'JoSAA + CSAB Super Combo'} (₹${suggestedCourses[0]?.priceInr ?? 1499})\n`
            : '') +
          `\nFormat Rules (IMPORTANT — clean, scannable output):\n` +
          `Use 3 short sections with clear bold headings and tight bullet points (max 120 words total):\n` +
          `**1. Best Counseling Path**\n- Recommend ONLY the counseling boards suited to their rank & home state.\n` +
          `**2. Top College Strategy**\n- Highlight the best Safe vs Moderate/Dream options from the Verified Cutoff Matches (if provided) or ask 1 short question for missing rank/category/state.\n` +
          `**3. Recommended Next Step**\n- Explain why **${suggestedCourses[0]?.title ?? 'our matching plan'}** fits this exact rank.${cutoffContext}`;

    const aiReply = await this.runAiProviders(systemPrompt, history, message, apiKey);
    if (aiReply) {
      const result = {
        reply: aiReply,
        collegeMatches,
        recommendedBoards,
        suggestedCourses,
        detectedProfile,
        poweredBy: 'agent' as const,
      };
      if (cacheKey) {
        await this.cache.set(cacheKey, result, 3600);
      }
      return result;
    }

    return {
      reply: this.buildFallbackReply(message, suggestedCourses, supportWhatsapp),
      collegeMatches,
      recommendedBoards,
      suggestedCourses,
      detectedProfile,
      poweredBy: 'advisor' as const,
    };
  }

  async getPredictorInsights(input: PredictorInsightsInput) {
    const rank = Math.max(1, input.rank);
    const rankBucket = Math.round(rank / 500) * 500;
    const category = input.category?.trim() || 'OPEN';
    const homeState = input.homeState?.trim() || 'Uttar Pradesh';
    const counseling = (input.counseling?.trim() || 'ALL') as CounselingBoard;

    const cacheKey = `insights:v1:${createHash('sha256')
      .update(`${rankBucket}|${category}|${homeState}|${counseling}|${input.round ?? ''}`.toLowerCase())
      .digest('hex')
      .slice(0, 24)}`;

    const cached = await this.cache.get<{
      insights: string;
      topPicks: CollegeMatchCard[];
      recommendedBoards: string[];
      suggestedCourses: SuggestedCourse[];
      poweredBy: 'agent' | 'advisor';
    }>(cacheKey);
    if (cached) return cached;

    const [pred, courses, apiKey] = await Promise.all([
      this.predictor.predict({
        counseling,
        rank,
        category,
        homeState,
        round: input.round,
        page: 1,
        pageSize: 12,
      }),
      this.prisma.course.findMany({
        where: { isActive: true },
        orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }],
      }),
      this.resolveGeminiKey(),
    ]);

    const items = (pred as { results?: Array<Record<string, unknown>> }).results ?? [];
    const safe = items.filter((r) => r.chance === 'Safe').slice(0, 2);
    const mod = items.filter((r) => r.chance === 'Moderate').slice(0, 2);
    const amb = items.filter((r) => r.chance === 'Ambitious').slice(0, 1);
    const pickedRaw = [...safe, ...mod, ...amb].length >= 3 ? [...safe, ...mod, ...amb] : items.slice(0, 5);

    const topPicks: CollegeMatchCard[] = pickedRaw.map((r, idx) => ({
      id: String(r.id ?? `ins-${idx}`),
      counseling: String(r.counseling ?? counseling),
      institute: String(r.institute ?? ''),
      program: String(r.program ?? r.academicProgram ?? ''),
      quota: String(r.quota ?? 'AI'),
      round: Number(r.round ?? 1),
      closingRank: Number(r.closingRank ?? 0),
      chance: (r.chance as 'Safe' | 'Moderate' | 'Ambitious') ?? 'Moderate',
    }));

    const { recommendedBoards, suggestedCourses } = this.deriveRankBasedCounseling(
      rank,
      homeState,
      topPicks,
      `${counseling} ${homeState}`,
      courses,
    );

    const pickLines = topPicks
      .map((m) => `- ${m.institute} | ${m.program} (${m.counseling}, Close: ${m.closingRank}, ${m.chance})`)
      .join('\n');

    const prompt =
      `Candidate Rank: ${rank}, Category: ${category}, Home State: ${homeState}, Board Filter: ${counseling}.\n` +
      `Priority Boards: ${recommendedBoards.join(', ')}\n` +
      `Best Matching Plan: ${suggestedCourses[0]?.title ?? 'JoSAA + CSAB Super Combo'} (₹${suggestedCourses[0]?.priceInr ?? 1499})\n` +
      `Top Cutoff Matches:\n${pickLines || 'No direct matches in selected filter; advise broader state + CSAB rounds.'}`;

    const systemPrompt =
      `You are the **College Info AI Insights Engine**. Give a crisp, high-value analysis of these rank predictor results (max 110 words).\n` +
      `Format strictly with 3 short bulleted points:\n` +
      `- **Best Pick & Branch ROI:** Which matched institute + branch is strongest and why.\n` +
      `- **Counseling Strategy:** Which priority boards (${recommendedBoards.join(', ')}) to participate in and Freeze/Float advice.\n` +
      `- **Recommended Counseling Pass:** Recommend **${suggestedCourses[0]?.title ?? 'JoSAA + CSAB Super Combo'} (₹${suggestedCourses[0]?.priceInr ?? 1499})** tailored to this rank.`;

    const aiReply = await this.runAiProviders(systemPrompt, [], prompt, apiKey);
    const insightsText =
      aiReply ??
      `**Best Pick & Branch ROI:** At rank ${rank.toLocaleString('en-IN')} (${category}, ${homeState}), prioritize ${topPicks[0]?.institute ?? 'top NIT/IIIT & State Government options'} in ${topPicks[0]?.program ?? 'CSE/ECE'}.\n` +
        `**Counseling Strategy:** Actively participate in **${recommendedBoards.join(' + ') || 'JoSAA + CSAB'}** using Float in early rounds to capture late-round upgrades.\n` +
        `**Recommended Counseling Pass:** **${suggestedCourses[0]?.title ?? 'JoSAA + CSAB Super Combo'} (₹${suggestedCourses[0]?.priceInr ?? 1499})** locks your full preference order.`;

    const response = {
      insights: insightsText,
      topPicks,
      recommendedBoards,
      suggestedCourses,
      poweredBy: aiReply ? ('agent' as const) : ('advisor' as const),
    };

    await this.cache.set(cacheKey, response, 7200);
    return response;
  }

  async transcribeAudio(
    audioBuffer: Buffer,
    mimeType = 'audio/webm',
    filename = 'voice.webm',
  ): Promise<string> {
    const groqKey = process.env.GROQ_API_KEY?.trim();
    if (!groqKey) {
      throw new Error('GROQ_API_KEY is not configured for voice transcription.');
    }
    if (!audioBuffer || audioBuffer.length === 0) {
      return '';
    }

    const form = new FormData();
    const blob = new Blob([new Uint8Array(audioBuffer)], {
      type: mimeType || 'audio/webm',
    });
    form.append('file', blob, filename || 'voice.webm');
    form.append('model', 'whisper-large-v3-turbo');
    form.append('response_format', 'json');

    const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${groqKey}`,
      },
      body: form,
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      this.logger.warn(`Groq Whisper STT failed (${res.status}): ${errText.slice(0, 160)}`);
      throw new Error(`Voice transcription failed (${res.status})`);
    }

    const data = (await res.json()) as { text?: string };
    return (data.text ?? '').trim();
  }

  private cleanTextForSpeech(raw: string): string {
    return raw
      .replace(/https?:\/\/\S+/g, '')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/[*_`#>]/g, '')
      .replace(/•/g, ', ')
      .replace(/\n+/g, '. ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 650);
  }

  async synthesizeSpeech(rawText: string, voice?: string): Promise<Buffer | null> {
    const cleanText = this.cleanTextForSpeech(rawText);
    if (!cleanText) return null;

    const hasDevanagari = /[\u0900-\u097F]/.test(cleanText);
    const selectedVoice =
      voice && /^[a-z]{2}-[A-Z]{2}-[A-Za-z]+Neural$/.test(voice)
        ? voice
        : hasDevanagari
          ? 'hi-IN-SwaraNeural'
          : 'en-IN-NeerjaNeural';

    const cacheKey = `tts:v1:${createHash('sha256')
      .update(`${selectedVoice}|${cleanText}`)
      .digest('hex')
      .slice(0, 24)}`;

    const cachedBase64 = await this.cache.get<string>(cacheKey);
    if (cachedBase64) {
      return Buffer.from(cachedBase64, 'base64');
    }

    try {
      const tts = new MsEdgeTTS();
      await tts.setMetadata(
        selectedVoice,
        OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3,
      );
      const { audioStream } = tts.toStream(cleanText);

      const audioBuffer = await new Promise<Buffer>((resolve, reject) => {
        const chunks: Buffer[] = [];
        const timer = setTimeout(() => {
          reject(new Error('Edge TTS timeout'));
        }, 9000);

        audioStream.on('data', (chunk: Buffer) => {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        });
        audioStream.on('end', () => {
          clearTimeout(timer);
          resolve(Buffer.concat(chunks));
        });
        audioStream.on('error', (err: Error) => {
          clearTimeout(timer);
          reject(err);
        });
      });

      if (audioBuffer.length > 0) {
        await this.cache.set(cacheKey, audioBuffer.toString('base64'), 3600);
        return audioBuffer;
      }
      return null;
    } catch (err) {
      this.logger.warn(
        `Edge TTS synthesis failed: ${err instanceof Error ? err.message : String(err)}`,
      );
      return null;
    }
  }
}
