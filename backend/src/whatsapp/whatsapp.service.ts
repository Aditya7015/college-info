import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ChatProfileInput, ChatService } from '../chat/chat.service.js';
import { CacheService } from '../common/cache.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { generatePaymentReceiptPdf } from './receipt-pdf.js';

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

  async sendText(
    phone: string,
    text: string,
    attachment?: {
      documentBase64: string;
      fileName: string;
      mimeType?: string;
    },
  ) {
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
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          phone,
          text,
          ...(attachment
            ? {
                documentBase64: attachment.documentBase64,
                fileName: attachment.fileName,
                mimeType: attachment.mimeType || 'application/pdf',
              }
            : {}),
        }),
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
      `🎉 *Welcome to College Info, ${firstName}!* ✨\n\n` +
      `Your enrollment is officially confirmed & your PDF receipt is attached above. 📄✅\n\n` +
      `🧾 *PAYMENT RECEIPT*\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `🆔 *Receipt No:* ${receiptNo}\n` +
      `🎓 *Program:* ${courseTitle}\n` +
      amountLine.replace('• ', '💰 ') +
      refLine.replace('• ', '🔖 ') +
      rankLine.replace('• ', '🎯 ') +
      `✅ *Status:* VERIFIED\n` +
      `🕒 *Date:* ${paidDate} IST\n` +
      `━━━━━━━━━━━━━━━━━━━━\n\n` +
      `📞 *Senior Counselor Connect:*\n` +
      `Our admission counselor will reach out to you shortly to plan your choice filling & college priority list!\n\n` +
      `🤖 *Your 24/7 AI Mentor is Live Right Here!*\n` +
      `Try replying right now with:\n` +
      `👉 _"Rank ${enrollment.examRank || '42000'} ${enrollment.category || 'OBC'} UP home state, best colleges?"_\n\n` +
      `I'll instantly check live cutoffs across *JoSAA, CSAB, AKTU, JAC, IPU, MPDTE, WBJEE & REAP*! 🚀`;

    let attachment:
      | { documentBase64: string; fileName: string; mimeType: string }
      | undefined;
    try {
      const pdfBuffer = await generatePaymentReceiptPdf(enrollment);
      attachment = {
        documentBase64: pdfBuffer.toString('base64'),
        fileName: `CollegeInfo-Receipt-${receiptNo}.pdf`,
        mimeType: 'application/pdf',
      };
    } catch (err) {
      this.logger.warn(
        `PDF receipt generation failed, sending text-only: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    if (!options?.immediate) {
      const jitterMs = 2500 + Math.floor(Math.random() * 3500);
      setTimeout(() => {
        void this.sendText(enrollment.phone, message, attachment);
      }, jitterMs);
      return { scheduled: true, delayMs: jitterMs, withPdf: Boolean(attachment) };
    }

    return this.sendText(enrollment.phone, message, attachment);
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
    suggestedCourses?: Array<{
      title: string;
      slug: string;
      priceInr: number;
    }>,
    studentContext?: {
      firstName?: string;
      enrolledCourseTitle?: string;
    },
  ): string {
    const greeting = studentContext?.firstName
      ? `Hey *${studentContext.firstName}* 👋 Great hearing from you! Here's what I pulled up for your profile:\n\n`
      : `Hey there! 👋 Thanks for messaging *College Info* — here's a quick breakdown for you:\n\n`;

    let clean = reply
      .replace(/^#{1,6}\s+(.+)$/gm, '✨ *$1*')
      .replace(/\*\*(.+?)\*\*/g, '*$1*')
      .trim();

    clean = `${greeting}${clean}`;

    if (collegeMatches && collegeMatches.length > 0) {
      const top = collegeMatches.slice(0, 5);
      const matchLines = top
        .map(
          (m, idx) =>
            `${idx + 1}. 🏛️ *${m.institute}*\n   📘 ${m.program}\n   📊 ${m.counseling} • Closing Rank: *${m.closingRank.toLocaleString('en-IN')}*`,
        )
        .join('\n\n');
      clean += `\n\n🎯 *Best Matching Colleges for You:*\n${matchLines}`;
    }

    if (recommendedBoards && recommendedBoards.length > 0) {
      clean += `\n\n📋 *Priority Counselings to Target:* ${recommendedBoards.join(' • ')}`;
    }

    if (studentContext?.enrolledCourseTitle) {
      clean += `\n\n🤝 _Since you're already enrolled in *${studentContext.enrolledCourseTitle}*, our senior counselor has your profile queued for 1-on-1 choice-filling guidance!_`;
    } else if (suggestedCourses && suggestedCourses.length > 0) {
      const topCourse = suggestedCourses[0];
      clean +=
        `\n\n💡 *Honest Advice Before Choice Filling:*\n` +
        `Cutoffs shift every round, and one wrong preference order can easily cost you a better college or branch. ` +
        `Our *${topCourse.title}* (just *₹${topCourse.priceInr.toLocaleString('en-IN')}*) gives you a personalized preference list + direct counselor support so you don't leave a better seat on the table! 🚀\n` +
        `👉 *Grab your spot here:* https://collegeinfo.dpdns.org/courses/${topCourse.slug}`;
    } else {
      clean +=
        `\n\n🚀 *Want our counselors to build your exact preference order?*\n` +
        `Check out our personalized counseling plans here: https://collegeinfo.dpdns.org/#courses`;
    }

    clean += `\n\n💬 _Feel free to ask me anything — branch vs college, round 2/CSAB strategy, or home-state quota. I'm right here!_`;

    if (clean.length > 3500) {
      clean = `${clean.slice(0, 3420)}...\n\n💡 _Reply with a specific board or branch and I'll break it down step by step!_`;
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

    const studentFirstName =
      enrollment?.studentName?.trim().split(/\s+/)[0] ||
      payload.pushName?.trim().split(/\s+/)[0];

    const result = await this.chatService.reply(cleanText, [], profile);
    const replyText = this.formatForWhatsApp(
      result.reply,
      result.collegeMatches,
      result.recommendedBoards,
      result.suggestedCourses,
      {
        firstName: studentFirstName,
        enrolledCourseTitle:
          enrollment?.paymentStatus === 'VERIFIED'
            ? enrollment.course?.title
            : undefined,
      },
    );

    return {
      replyText,
      poweredBy: result.poweredBy,
      studentMatched: Boolean(enrollment),
    };
  }
}
