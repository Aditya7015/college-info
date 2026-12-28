import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ChatProfileInput, ChatService } from '../chat/chat.service.js';
import { CacheService } from '../common/cache.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

export interface EnrollmentWelcomePayload {
  id: string;
  studentName: string;
  email?: string | null;
  phone: string;
  examRank?: string | null;
  category?: string | null;
  amountPaidInr?: number | null;
  utrNumber?: string | null;
  createdAt?: Date | string | null;
  course?: {
    title: string;
    slug?: string | null;
  } | null;
}

@Injectable()
export class WhatsappService {
  private readonly logger = new Logger(WhatsappService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly chatService: ChatService,
    private readonly cache: CacheService,
  ) {}

  private getWorkerUrl(): string {
    const configured = process.env.WHATSAPP_WORKER_URL?.trim();
    if (configured) return configured.replace(/\/+$/, '');
    return process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3002';
  }

  private getSecret(): string {
    const configured = process.env.WHATSAPP_SECRET?.trim();
    if (configured) return configured;
    return process.env.NODE_ENV === 'production'
      ? ''
      : 'college-info-wa-local-secret-2026';
  }

  verifyWebhookSecret(provided: string | undefined) {
    const expected = this.getSecret();
    if (!expected || !provided || provided.trim() !== expected) {
      throw new UnauthorizedException('Invalid WhatsApp webhook secret');
    }
  }

  private normalizeLast10(phone: string): string {
    const digits = phone.replace(/\D/g, '');
    return digits.length >= 10 ? digits.slice(-10) : digits;
  }

  private parseRankNumber(examRank?: string | null): number | undefined {
    if (!examRank) return undefined;
    const digits = examRank.replace(/\D/g, '');
    if (!digits) return undefined;
    const parsed = Number(digits);
    return Number.isFinite(parsed) && parsed >= 1 && parsed <= 2000000
      ? parsed
      : undefined;
  }

  async getWorkerStatus() {
    const workerUrl = this.getWorkerUrl();
    if (!workerUrl) {
      return {
        configured: false,
        connected: false,
        state: 'unconfigured',
        message: 'Set WHATSAPP_WORKER_URL to enable WhatsApp automation.',
      };
    }

    try {
      const res = await fetch(`${workerUrl}/health`, {
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) {
        return {
          configured: true,
          connected: false,
          state: 'unreachable',
          workerUrl,
        };
      }
      const data = (await res.json()) as Record<string, unknown>;
      return {
        configured: true,
        workerUrl,
        ...data,
      };
    } catch {
      return {
        configured: true,
        connected: false,
        state: 'offline',
        workerUrl,
      };
    }
  }

  async sendText(phone: string, text: string) {
    const workerUrl = this.getWorkerUrl();
    const secret = this.getSecret();
    if (!workerUrl || !secret) {
      this.logger.debug('WhatsApp worker not configured; skipping outbound message');
      return { sent: false, skipped: true };
    }

    try {
      const res = await fetch(`${workerUrl}/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-whatsapp-secret': secret,
        },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({ phone, text }),
      });

      const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (!res.ok) {
        this.logger.warn(`WhatsApp send failed (${res.status}): ${JSON.stringify(body)}`);
        return { sent: false, status: res.status, ...body };
      }
      return body;
    } catch (err) {
      this.logger.warn(
        `WhatsApp worker unreachable: ${err instanceof Error ? err.message : String(err)}`,
      );
      return { sent: false, error: 'Worker unreachable' };
    }
  }

  async sendEnrollmentWelcome(
    enrollment: EnrollmentWelcomePayload,
    options?: { immediate?: boolean },
  ) {
    const workerUrl = this.getWorkerUrl();
    if (!workerUrl || !enrollment.phone) return { sent: false, skipped: true };

    const dedupeKey = `wa:welcome:${enrollment.id}`;
    const alreadySent = await this.cache.get<{ sentAt: string }>(dedupeKey);
    if (alreadySent) {
      return { sent: false, deduplicated: true };
    }

    await this.cache.set(
      dedupeKey,
      { sentAt: new Date().toISOString() },
      86400,
    );

    const firstName = enrollment.studentName.trim().split(/\s+/)[0] || 'Student';
    const courseTitle = enrollment.course?.title || 'College Info Counseling Program';
    const receiptNo = `CI-${enrollment.id.slice(-6).toUpperCase()}`;
    const amountLine =
      typeof enrollment.amountPaidInr === 'number' && enrollment.amountPaidInr > 0
        ? `• *Amount Paid:* ₹${enrollment.amountPaidInr.toLocaleString('en-IN')}\n`
        : '';
    const refLine = enrollment.utrNumber
      ? `• *Payment Ref:* \`${enrollment.utrNumber}\`\n`
      : '';
    const rankLine = enrollment.examRank
      ? `• *Rank / Category:* ${enrollment.examRank}${enrollment.category ? ` (${enrollment.category})` : ''}\n`
      : '';
    const paidDate = enrollment.createdAt
      ? new Date(enrollment.createdAt).toLocaleString('en-IN', {
          timeZone: 'Asia/Kolkata',
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : new Date().toLocaleString('en-IN', {
          timeZone: 'Asia/Kolkata',
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });

    const message =
      `🧾 *PAYMENT RECEIPT — COLLEGE INFO*\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `• *Receipt No:* ${receiptNo}\n` +
      `• *Student:* ${enrollment.studentName}\n` +
      `• *Program:* ${courseTitle}\n` +
      amountLine +
      refLine +
      rankLine +
      `• *Status:* ✅ VERIFIED\n` +
      `• *Date:* ${paidDate} IST\n` +
      `━━━━━━━━━━━━━━━━━━━━\n\n` +
      `Hi *${firstName}*, thank you for enrolling! 🎉\n\n` +
      `📞 *Counselor Connect:* Our senior counselor will connect with you shortly to guide your choice filling and admission roadmap.\n\n` +
      `🤖 Meanwhile, your 24/7 *WhatsApp AI Mentor* is active right here — reply with your *Rank, Category & Home State* (e.g. _"Rank 42000 OBC UP"_) for instant cutoff predictions across *JoSAA, CSAB, AKTU, JAC, IPU, MPDTE, WBJEE & REAP*.`;

    if (!options?.immediate) {
      const jitterMs = 2500 + Math.floor(Math.random() * 3500);
      setTimeout(() => {
        void this.sendText(enrollment.phone, message);
      }, jitterMs);
      return { scheduled: true, delayMs: jitterMs };
    }

    return this.sendText(enrollment.phone, message);
  }

  private formatForWhatsApp(
    reply: string,
    collegeMatches?: Array<{
      institute: string;
      program: string;
      closingRank: number;
      counseling: string;
    }>,
    recommendedBoards?: string[],
  ): string {
    let clean = reply
      .replace(/^#{1,6}\s+(.+)$/gm, '*$1*')
      .replace(/\*\*(.+?)\*\*/g, '*$1*')
      .trim();

    if (collegeMatches && collegeMatches.length > 0) {
      const top = collegeMatches.slice(0, 5);
      const matchLines = top
        .map(
          (m, idx) =>
            `${idx + 1}. *${m.institute}*\n   ${m.program} (${m.counseling} • Closing: ${m.closingRank.toLocaleString('en-IN')})`,
        )
        .join('\n');
      clean += `\n\n🎓 *Top Cutoff Matches:*\n${matchLines}`;
    }

    if (recommendedBoards && recommendedBoards.length > 0) {
      clean += `\n\n📋 *Priority Boards:* ${recommendedBoards.join(', ')}`;
    }

    if (clean.length > 3500) {
      clean = `${clean.slice(0, 3450)}...\n\n_Ask a follow-up for more details._`;
    }
    return clean;
  }

  async handleIncomingMessage(payload: {
    phone: string;
    text: string;
    pushName?: string;
  }) {
    const cleanText = payload.text.trim();
    const last10 = this.normalizeLast10(payload.phone);
    if (!cleanText || !last10) {
      return { replyText: '' };
    }

    // Per-user hourly rate limit (15 messages/hour)
    const rlKey = `wa:rl:${last10}`;
    const currentCount = (await this.cache.get<number>(rlKey)) ?? 0;
    if (currentCount >= 15) {
      return {
        replyText:
          'You have reached the hourly WhatsApp AI message limit. Please try again in a little while or use the Rank Predictor on https://collegeinfo.dpdns.org',
      };
    }
    await this.cache.set(rlKey, currentCount + 1, 3600);

    // Hydrate student profile from latest enrollment or lead
    const enrollment = await this.prisma.enrollment.findFirst({
      where: { phone: { endsWith: last10 } },
      orderBy: { createdAt: 'desc' },
      include: { course: { select: { title: true } } },
    });

    const profile: ChatProfileInput = {};
    if (enrollment) {
      const parsedRank = this.parseRankNumber(enrollment.examRank);
      if (parsedRank) profile.rank = parsedRank;
      if (enrollment.category) profile.category = enrollment.category;
    }

    const result = await this.chatService.reply(cleanText, [], profile);
    const replyText = this.formatForWhatsApp(
      result.reply,
      result.collegeMatches,
      result.recommendedBoards,
    );

    return {
      replyText,
      poweredBy: result.poweredBy,
      studentMatched: Boolean(enrollment),
    };
  }
}
