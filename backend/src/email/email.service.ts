import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export interface SendEmailPayload {
  to: string;
  toName?: string;
  subject: string;
  html: string;
  text?: string;
}

export interface CampaignPayload {
  audience: 'all' | 'leads' | 'enrolled' | 'custom';
  subject: string;
  headline: string;
  body: string;
  ctaText?: string;
  ctaUrl?: string;
  customEmails?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidEmail(email: string | null | undefined): email is string {
  return Boolean(email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()));
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(private readonly prisma: PrismaService) {}

  private async resolveConfig() {
    const rows = await this.prisma.siteSetting.findMany({
      where: {
        key: {
          in: ['brevo_api_key', 'resend_api_key', 'email_from', 'support_email'],
        },
      },
    });
    const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));

    const brevoKey = (process.env.BREVO_API_KEY || map.brevo_api_key || '').trim();
    const resendKey = (process.env.RESEND_API_KEY || map.resend_api_key || '').trim();
    const fromEmail = (
      process.env.EMAIL_FROM ||
      map.email_from ||
      map.support_email ||
      'support@collegeinfo.app'
    ).trim();

    const provider: 'brevo' | 'resend' | 'none' = brevoKey
      ? 'brevo'
      : resendKey
        ? 'resend'
        : 'none';

    return { provider, brevoKey, resendKey, fromEmail, fromName: 'College Info Counseling' };
  }

  async sendEmail(
    payload: SendEmailPayload,
  ): Promise<{ sent: boolean; provider: string; error?: string }> {
    const cfg = await this.resolveConfig();
    if (cfg.provider === 'none') {
      return { sent: false, provider: 'none', error: 'No email API key configured' };
    }

    try {
      if (cfg.provider === 'brevo') {
        const res = await fetch('https://api.brevo.com/v3/smtp/email', {
          method: 'POST',
          headers: {
            'api-key': cfg.brevoKey,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            sender: { name: cfg.fromName, email: cfg.fromEmail },
            to: [{ email: payload.to, name: payload.toName || payload.to }],
            subject: payload.subject,
            htmlContent: payload.html,
            textContent: payload.text,
          }),
          signal: AbortSignal.timeout(12000),
        });
        if (!res.ok) {
          const errText = await res.text();
          this.logger.warn(`Brevo send failed (${res.status}): ${errText}`);
          return { sent: false, provider: 'brevo', error: `Brevo ${res.status}: ${errText}` };
        }
        return { sent: true, provider: 'brevo' };
      }

      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: `${cfg.fromName} <${cfg.fromEmail}>`,
          to: [payload.to],
          subject: payload.subject,
          html: payload.html,
          text: payload.text,
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) {
        const errText = await res.text();
        this.logger.warn(`Resend send failed (${res.status}): ${errText}`);
        return { sent: false, provider: 'resend', error: `Resend ${res.status}: ${errText}` };
      }
      return { sent: true, provider: 'resend' };
    } catch (err: any) {
      const message = err?.message ?? 'Email request failed';
      this.logger.warn(`Email error (${cfg.provider}): ${message}`);
      return { sent: false, provider: cfg.provider, error: message };
    }
  }

  async sendEnrollmentConfirmation(enrollment: {
    id: string;
    studentName: string;
    email: string;
    phone: string;
    amountPaidInr: number;
    utrNumber?: string | null;
    jeeRank?: number | null;
    category?: string | null;
    course?: { title?: string | null } | null;
  }) {
    if (!isValidEmail(enrollment.email)) return;

    const courseTitle = enrollment.course?.title || 'Engineering Counseling Plan';
    const refCode = enrollment.utrNumber || `CI-${enrollment.id.slice(-6).toUpperCase()}`;
    const safeName = escapeHtml(enrollment.studentName);
    const safeCourse = escapeHtml(courseTitle);
    const safeRef = escapeHtml(refCode);

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px;">
          <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.08em;color:#2563eb;text-transform:uppercase;">College Info Counseling</p>
          <h1 style="margin:0 0 12px;font-size:22px;color:#0f172a;">Enrollment Confirmed!</h1>
          <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334155;">
            Hi <strong>${safeName}</strong>, your enrollment for <strong>${safeCourse}</strong> is confirmed.
          </p>
          <div style="background:#f1f5f9;border-radius:12px;padding:16px;margin-bottom:20px;font-size:13px;line-height:1.7;">
            <div><strong>Plan:</strong> ${safeCourse}</div>
            <div><strong>Amount Paid:</strong> ₹${enrollment.amountPaidInr}</div>
            <div><strong>Payment Reference:</strong> ${safeRef}</div>
            <div><strong>Enrollment ID:</strong> ${escapeHtml(enrollment.id)}</div>
          </div>
          <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#334155;">
            Our counseling mentor will reach out on WhatsApp (<strong>${escapeHtml(enrollment.phone)}</strong>) with your customized choice-filling preference sheet and round guidance.
          </p>
          <a href="https://wa.me/919416341454" style="display:inline-block;background:#16a34a;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:12px 20px;border-radius:10px;">
            Message Mentor on WhatsApp
          </a>
          <p style="margin:24px 0 0;font-size:12px;color:#64748b;">
            College Info • <a href="https://collegeinfo.app" style="color:#2563eb;">collegeinfo.app</a> • support@collegeinfo.app
          </p>
        </div>
      </div>
    `;

    const result = await this.sendEmail({
      to: enrollment.email.trim(),
      toName: enrollment.studentName,
      subject: `Enrollment Confirmed: ${courseTitle} — College Info`,
      html,
      text: `Hi ${enrollment.studentName}, your enrollment for ${courseTitle} (₹${enrollment.amountPaidInr}, Ref: ${refCode}) is confirmed. Need help? WhatsApp +91 94163 41454 or visit https://collegeinfo.app.`,
    });

    if (result.sent) {
      this.logger.log(
        `Sent booking confirmation email via ${result.provider} to ${enrollment.email}`,
      );
    }
  }

  async getStats() {
    const [cfg, leads, enrollments] = await Promise.all([
      this.resolveConfig(),
      this.prisma.lead.findMany({ select: { email: true } }),
      this.prisma.enrollment.findMany({
        select: { email: true, paymentStatus: true },
      }),
    ]);

    const leadEmails = new Set(
      leads.map((l) => l.email?.trim().toLowerCase()).filter(isValidEmail),
    );
    const enrolledEmails = new Set(
      enrollments.map((e) => e.email?.trim().toLowerCase()).filter(isValidEmail),
    );
    const allEmails = new Set([...leadEmails, ...enrolledEmails]);

    return {
      configured: cfg.provider !== 'none',
      provider: cfg.provider,
      fromEmail: cfg.fromEmail,
      leadsCount: leadEmails.size,
      enrolledCount: enrolledEmails.size,
      uniqueRecipientsCount: allEmails.size,
    };
  }

  async sendPromotionalCampaign(payload: CampaignPayload) {
    const cfg = await this.resolveConfig();
    if (cfg.provider === 'none') {
      throw new BadRequestException(
        'Email provider is not configured yet. Add BREVO_API_KEY or RESEND_API_KEY first.',
      );
    }
    if (!payload.subject?.trim() || !payload.headline?.trim() || !payload.body?.trim()) {
      throw new BadRequestException('Subject, headline, and message body are required.');
    }

    const recipients = new Set<string>();
    if (payload.audience === 'custom') {
      for (const part of (payload.customEmails || '').split(/[\s,;]+/)) {
        const clean = part.trim().toLowerCase();
        if (isValidEmail(clean)) recipients.add(clean);
      }
    } else {
      if (payload.audience === 'all' || payload.audience === 'leads') {
        const leads = await this.prisma.lead.findMany({ select: { email: true } });
        for (const l of leads) {
          if (isValidEmail(l.email)) recipients.add(l.email.trim().toLowerCase());
        }
      }
      if (payload.audience === 'all' || payload.audience === 'enrolled') {
        const enrollments = await this.prisma.enrollment.findMany({
          select: { email: true },
        });
        for (const e of enrollments) {
          if (isValidEmail(e.email)) recipients.add(e.email.trim().toLowerCase());
        }
      }
    }

    const list = Array.from(recipients);
    if (list.length === 0) {
      throw new BadRequestException('No valid candidate email addresses found for this audience.');
    }

    const safeHeadline = escapeHtml(payload.headline.trim());
    const safeBody = escapeHtml(payload.body.trim()).replace(/\n/g, '<br/>');
    const ctaUrl =
      payload.ctaUrl && /^https?:\/\//i.test(payload.ctaUrl.trim())
        ? payload.ctaUrl.trim()
        : 'https://collegeinfo.app/courses';
    const ctaText = escapeHtml(payload.ctaText?.trim() || 'Explore Counseling Plans');

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px;">
          <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.08em;color:#2563eb;text-transform:uppercase;">College Info Counseling</p>
          <h1 style="margin:0 0 14px;font-size:22px;color:#0f172a;">${safeHeadline}</h1>
          <p style="margin:0 0 22px;font-size:14px;line-height:1.65;color:#334155;">${safeBody}</p>
          <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:12px 20px;border-radius:10px;">
            ${ctaText}
          </a>
          <p style="margin:24px 0 0;font-size:12px;color:#64748b;">
            College Info • <a href="https://collegeinfo.app" style="color:#2563eb;">collegeinfo.app</a> • Reply to support@collegeinfo.app to opt out.
          </p>
        </div>
      </div>
    `;

    let sentCount = 0;
    let failedCount = 0;
    const errors: string[] = [];

    for (const to of list) {
      const res = await this.sendEmail({
        to,
        subject: payload.subject.trim(),
        html,
        text: `${payload.headline.trim()}\n\n${payload.body.trim()}\n\n${ctaUrl}`,
      });
      if (res.sent) {
        sentCount++;
      } else {
        failedCount++;
        if (res.error && errors.length < 5) errors.push(`${to}: ${res.error}`);
      }
      await new Promise((r) => setTimeout(r, 120));
    }

    return {
      provider: cfg.provider,
      totalRecipients: list.length,
      sentCount,
      failedCount,
      errors,
    };
  }
}
