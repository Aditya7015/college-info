import { Injectable, Logger, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { ChatProfileInput, ChatService, ChatTurn } from '../chat/chat.service.js';
import { CacheService } from '../common/cache.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { generatePaymentReceiptPdf } from './receipt-pdf.js';
import { WhatsappQueueService } from './whatsapp-queue.service.js';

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
export class WhatsappService implements OnModuleInit {
  private readonly logger = new Logger(WhatsappService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly chatService: ChatService,
    private readonly cache: CacheService,
    private readonly queue: WhatsappQueueService,
  ) {}

  onModuleInit() {
    this.queue.registerHandler(async (job) => {
      if (job.type === 'enrollment_welcome') {
        const res = await this.deliverEnrollmentWelcome(
          job.payload as EnrollmentWelcomePayload,
        );
        return Boolean((res as { sent?: boolean })?.sent);
      }
      return true;
    });
  }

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

    if (!options?.immediate) {
      await this.queue.enqueue('enrollment_welcome', enrollment);
      return { queued: true };
    }

    return this.deliverEnrollmentWelcome(enrollment);
  }

  async sendSignupOtp(input: { name: string; phone: string; otp: string }) {
    const firstName = input.name.trim().split(/\s+/)[0] || 'Student';
    const message =
      `🔐 *College Info Verification Code*\n\n` +
      `Hi *${firstName}*, your 6-digit verification code is:\n\n` +
      `*${input.otp}*\n\n` +
      `Valid for 10 minutes. Do not share this code with anyone.`;

    const res = await this.sendText(input.phone, message);
    const sent = Boolean((res as { sent?: boolean })?.sent);
    return {
      sent,
      error: (res as { error?: string })?.error,
    };
  }

  async sendPasswordResetOtp(input: { name: string; phone: string; otp: string }) {
    const firstName = input.name.trim().split(/\s+/)[0] || 'Student';
    const message =
      `🔑 *College Info Password Reset*\n\n` +
      `Hi *${firstName}*, your 6-digit password reset code is:\n\n` +
      `*${input.otp}*\n\n` +
      `Valid for 10 minutes. Ignore this if you didn't request a reset.`;

    const res = await this.sendText(input.phone, message);
    const sent = Boolean((res as { sent?: boolean })?.sent);
    return {
      sent,
      error: (res as { error?: string })?.error,
    };
  }

  async sendAdminOtp(input: { name: string; phone: string; otp: string }) {
    const message =
      `🛡️ *College Info Admin 2FA Code*\n\n` +
      `Your 6-digit Admin Panel login code is:\n\n` +
      `*${input.otp}*\n\n` +
      `Valid for 10 minutes. Do not share this code.`;

    const res = await this.sendText(input.phone, message);
    const sent = Boolean((res as { sent?: boolean })?.sent);
    return {
      sent,
      error: (res as { error?: string })?.error,
    };
  }

  private async deliverEnrollmentWelcome(enrollment: EnrollmentWelcomePayload) {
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

    return this.sendText(enrollment.phone, message, attachment);
  }

  private formatForWhatsApp(reply: string): string {
    let clean = reply
      .replace(/^#{1,6}\s+(.+)$/gm, '*$1*')
      .replace(/\*\*(.+?)\*\*/g, '*$1*')
      .trim();

    if (clean.length > 1200) {
      clean = `${clean.slice(0, 1170).trim()}...`;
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

    // Per-user hourly rate limit (20 messages/hour)
    const rlKey = `wa:rl:${last10}`;
    const currentCount = (await this.cache.get<number>(rlKey)) ?? 0;
    if (currentCount >= 20) {
      return {
        replyText:
          'Hey, we have hit the hourly message limit here 😅 Please message again in a little while or check https://collegeinfo.app',
      };
    }
    await this.cache.set(rlKey, currentCount + 1, 3600);

    // Hydrate student profile from latest enrollment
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

    const histKey = `wa:hist:${last10}`;
    const turnKey = `wa:turns:${last10}`;
    const history = (await this.cache.get<ChatTurn[]>(histKey)) ?? [];
    const turnCount = ((await this.cache.get<number>(turnKey)) ?? 0) + 1;
    await this.cache.set(turnKey, turnCount, 86400);

    const result = await this.chatService.reply(cleanText, history, profile, {
      channel: 'whatsapp',
      studentFirstName,
      enrolledCourseTitle:
        enrollment?.paymentStatus === 'VERIFIED'
          ? enrollment.course?.title
          : undefined,
      turnCount,
    });

    const replyText = this.formatForWhatsApp(result.reply);

    const updatedHistory: ChatTurn[] = (
      [
        ...history,
        { role: 'user' as const, text: cleanText },
        { role: 'model' as const, text: replyText },
      ] satisfies ChatTurn[]
    ).slice(-6);
    await this.cache.set(histKey, updatedHistory, 7200);

    return {
      replyText,
      poweredBy: result.poweredBy,
      studentMatched: Boolean(enrollment),
      turnCount,
    };
  }
}
