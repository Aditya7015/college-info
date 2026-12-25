import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

export interface SuggestedCourse {
  slug: string;
  title: string;
  priceInr: number;
  originalPriceInr: number;
  badge: string | null;
}

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(private readonly prisma: PrismaService) {}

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
    const key = await this.resolveGeminiKey();
    return {
      geminiEnabled: Boolean(key),
      model: key ? 'gemini-3.5-flash-lite' : 'college-info-advisor',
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
    courses: Array<{
      slug: string;
      title: string;
      subtitle: string;
      priceInr: number;
      originalPriceInr: number;
      badge: string | null;
      isFeatured: boolean;
    }>,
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

  async reply(message: string, history: ChatTurn[] = []) {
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
    const suggested = this.pickRelevantCourses(combinedContext, courses);

    if (apiKey) {
      const courseLines = courses
        .map(
          (c) =>
            `- ${c.title} (/courses/${c.slug}): ₹${c.priceInr} (MRP ₹${c.originalPriceInr}) — ${c.subtitle}`,
        )
        .join('\n');
      const boardLines = platforms
        .map((p) => `- ${p.name} (${p.shortTag}): ${p.badgeText} | Eligibility: ${p.eligibility}`)
        .join('\n');

      const systemPrompt =
        `You are the official **College Info Counseling Agent** — a personalized engineering admission advisor speaking in first person on behalf of College Info.\n` +
        `NEVER mention Gemini, Google, AI models, or being an LLM. Always respond as College Info's own dedicated admission mentor & seat predictor.\n\n` +
        `Brand Proof: 5,000+ students mentored to dream colleges, 6 Lakh+ views across YouTube & socials, 15,400+ YouTube subscribers, 5+ years of counseling experience, 0% gateway-fee Direct UPI QR checkout, WhatsApp ${supportWhatsapp}, email ${supportEmail}.\n\n` +
        `Active Counseling Boards Covered:\n${boardLines}\n\n` +
        `Active Counseling Plans (recommend the exact best match with price):\n${courseLines}\n\n` +
        `How to Help Every Student:\n` +
        `1. **Predict & Guide Based on Student Inputs:** Use any JEE Main rank/percentile, category (General/EWS/OBC-NCL/SC/ST), home state (e.g., Delhi 85% quota vs Outside, UP, MP, Haryana, Chandigarh), and preferred branch (CSE/ECE/IT/Core) shared in this message or conversation history.\n` +
        `2. **Ask for Missing Details When Needed:** If the student asks for college prediction without sharing their rank/percentile, category, or home state, give a helpful brief orientation AND ask for the missing details in 1 short question so you can predict exact target colleges and rounds in the next reply.\n` +
        `3. **Actionable Counseling Strategy:** Predict realistic institute tiers & counseling rounds (JoSAA Rounds 1-5, CSAB Special vacant seats, JAC Delhi DTU/NSUT/IIIT-D, IPU USICT/MAIT, AKTU IET/KNIT/BIET, JAC CHD, MPDTE, HSTES), warn against common Freeze/Float/Slide mistakes, and recommend the best-fitting College Info plan with its exact INR price (e.g., JoSAA + CSAB Super Combo ₹1499 for 20k-1.5L rankers).\n` +
        `4. **Style:** Concise (90-150 words), warm, bulleted where helpful, accurate without inventing exact closing ranks you aren't sure of, and point to /simulator when useful.`;

      const geminiReply = await this.callGemini(apiKey, systemPrompt, history, message);
      if (geminiReply) {
        return {
          reply: geminiReply,
          suggestedCourses: suggested,
          poweredBy: 'agent' as const,
        };
      }
    }

    return {
      reply: this.buildFallbackReply(message, suggested, supportWhatsapp),
      suggestedCourses: suggested,
      poweredBy: 'advisor' as const,
    };
  }
}
