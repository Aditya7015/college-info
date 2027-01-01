import { BadRequestException, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { EmailQueueService } from './email-queue.service.js';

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

const LOGO_URL = 'https://collegeinfo.app/apple-icon.png';

interface BrandShellOptions {
  preheader: string;
  badgeText: string;
  badgeBg: string;
  badgeColor: string;
  headline: string;
  bodyHtml: string;
  isPromotional?: boolean;
}

function renderBrandedEmailShell(opts: BrandShellOptions): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(opts.headline)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(opts.preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 10px 30px rgba(15,23,42,0.06);">
          <!-- Premium Brand Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#060b18 0%,#0f172a 60%,#1e3a8a 100%);padding:26px 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align:middle;">
                    <table role="presentation" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="vertical-align:middle;padding-right:12px;">
                          <img src="${LOGO_URL}" alt="College Info" width="44" height="44" style="display:block;width:44px;height:44px;border-radius:12px;border:1px solid rgba(255,255,255,0.2);background:#000000;" />
                        </td>
                        <td style="vertical-align:middle;">
                          <div style="font-size:19px;font-weight:800;color:#ffffff;letter-spacing:-0.02em;line-height:1.2;">
                            College<span style="color:#38bdf8;">Info</span>
                          </div>
                          <div style="font-size:11px;font-weight:600;color:#94a3b8;margin-top:2px;">
                            5,000+ Mentored &bull; 14,000+ Community &bull; 5+ Years Exp
                          </div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" style="vertical-align:middle;">
                    <span style="display:inline-block;background:${opts.badgeBg};color:${opts.badgeColor};font-size:10px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;padding:6px 10px;border-radius:999px;">
                      ${escapeHtml(opts.badgeText)}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:28px 28px 22px;">
              <h1 style="margin:0 0 14px;font-size:22px;line-height:1.3;font-weight:800;color:#0f172a;">
                ${escapeHtml(opts.headline)}
              </h1>
              ${opts.bodyHtml}
            </td>
          </tr>

          <!-- Ecosystem Redirectors Strip -->
          <tr>
            <td style="padding:0 28px 24px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;padding:14px 16px;">
                <tr>
                  <td style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:#475569;padding-bottom:10px;">
                    Explore College Info Ecosystem
                  </td>
                </tr>
                <tr>
                  <td style="font-size:12px;line-height:1.8;">
                    <a href="https://collegeinfo.app" style="color:#2563eb;font-weight:700;text-decoration:none;margin-right:14px;">&#127760; Official Website</a>
                    <a href="https://collegeinfo.app/simulator" style="color:#2563eb;font-weight:700;text-decoration:none;margin-right:14px;">&#129518; Free Rank Predictor</a>
                    <a href="https://collegeinfo.app/download" style="color:#059669;font-weight:700;text-decoration:none;margin-right:14px;">&#128241; Android App</a>
                    <a href="https://collegeinfo.app/courses" style="color:#2563eb;font-weight:700;text-decoration:none;">&#128203; All Counseling Plans</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Brand Footer & Social Channels -->
          <tr>
            <td style="background-color:#0f172a;padding:22px 28px;color:#cbd5e1;font-size:12px;line-height:1.6;">
              <div style="font-weight:700;color:#ffffff;margin-bottom:8px;">
                Connect with College Info Counseling
              </div>
              <div style="margin-bottom:12px;">
                <a href="https://www.youtube.com/@collegeinfo77" style="color:#38bdf8;text-decoration:none;font-weight:600;margin-right:12px;">YouTube (@collegeinfo77)</a>
                <a href="https://www.instagram.com/collegeinfo7/" style="color:#38bdf8;text-decoration:none;font-weight:600;margin-right:12px;">Instagram</a>
                <a href="https://www.linkedin.com/company/college-info7" style="color:#38bdf8;text-decoration:none;font-weight:600;margin-right:12px;">LinkedIn</a>
                <a href="https://www.facebook.com/collegeinfo77/" style="color:#38bdf8;text-decoration:none;font-weight:600;">Facebook</a>
              </div>
              <div style="color:#94a3b8;font-size:11px;">
                WhatsApp Mentor Desk: <a href="https://wa.me/919416341454" style="color:#4ade80;text-decoration:none;font-weight:600;">+91 94163 41454</a> &bull;
                Email: <a href="mailto:support@collegeinfo.app" style="color:#cbd5e1;text-decoration:none;">support@collegeinfo.app</a><br/>
                JoSAA &bull; CSAB &bull; JAC Delhi &bull; IPU &bull; AKTU &bull; MPDTE &bull; HSTES
                ${opts.isPromotional ? '<br/>You are receiving this counseling update because you registered on collegeinfo.app. Reply to opt out.' : ''}
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

@Injectable()
export class EmailService implements OnModuleInit {
  private readonly logger = new Logger(EmailService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailQueue: EmailQueueService,
  ) {}

  onModuleInit() {
    this.emailQueue.registerHandler(async (job) => {
      const res = await this.sendEmail(job.payload);
      return res.sent;
    });
  }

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

    const html = renderBrandedEmailShell({
      preheader: `Enrollment confirmed for ${courseTitle} (Ref: ${refCode})`,
      badgeText: 'Enrollment Confirmed',
      badgeBg: 'rgba(16,185,129,0.2)',
      badgeColor: '#6ee7b7',
      headline: `Welcome aboard, ${enrollment.studentName}!`,
      bodyHtml: `
        <p style="margin:0 0 16px;font-size:14px;line-height:1.65;color:#334155;">
          Your payment and enrollment for <strong>${safeCourse}</strong> have been verified. You now have priority access to your personalized counseling roadmap.
        </p>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin-bottom:20px;font-size:13px;line-height:1.8;">
          <tr><td style="color:#64748b;width:140px;"><strong>Plan Enrolled:</strong></td><td style="color:#0f172a;font-weight:700;">${safeCourse}</td></tr>
          <tr><td style="color:#64748b;"><strong>Amount Paid:</strong></td><td style="color:#059669;font-weight:800;">&#8377;${enrollment.amountPaidInr}</td></tr>
          <tr><td style="color:#64748b;"><strong>Payment Ref:</strong></td><td style="color:#0f172a;">${safeRef}</td></tr>
          <tr><td style="color:#64748b;"><strong>Enrollment ID:</strong></td><td style="color:#0f172a;">${escapeHtml(enrollment.id)}</td></tr>
          <tr><td style="color:#64748b;"><strong>WhatsApp Number:</strong></td><td style="color:#0f172a;">${escapeHtml(enrollment.phone)}</td></tr>
        </table>
        <div style="background:#eff6ff;border-left:4px solid #2563eb;border-radius:8px;padding:12px 14px;margin-bottom:20px;font-size:13px;line-height:1.65;color:#1e293b;">
          <strong>What happens next:</strong><br/>
          1. Our mentor will message you on WhatsApp (<strong>${escapeHtml(enrollment.phone)}</strong>) shortly.<br/>
          2. We prepare your rank-verified Choice-Filling Preference Order PDF.<br/>
          3. You get round-by-round Float, Slide &amp; Freeze guidance until seat allotment.
        </div>
        <table role="presentation" cellspacing="0" cellpadding="0">
          <tr>
            <td style="padding-right:10px;padding-bottom:8px;">
              <a href="https://wa.me/919416341454" style="display:inline-block;background:#16a34a;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:12px 18px;border-radius:10px;">
                Message Mentor on WhatsApp
              </a>
            </td>
            <td style="padding-bottom:8px;">
              <a href="https://collegeinfo.app/download" style="display:inline-block;background:#0f172a;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:12px 18px;border-radius:10px;">
                Get Android App
              </a>
            </td>
          </tr>
        </table>
      `,
    });

    await this.emailQueue.enqueue('transactional_booking', {
      to: enrollment.email.trim(),
      toName: enrollment.studentName,
      subject: `Enrollment Confirmed: ${courseTitle} — College Info`,
      html,
      text: `Hi ${enrollment.studentName}, your enrollment for ${courseTitle} (₹${enrollment.amountPaidInr}, Ref: ${refCode}) is confirmed. Need help? WhatsApp +91 94163 41454 or visit https://collegeinfo.app.`,
    });

    this.logger.log(`Queued booking confirmation email for ${enrollment.email}`);
  }

  async sendWelcomeEmail(student: {
    name: string;
    email: string;
    examRank?: string | null;
    targetCounseling?: string | null;
  }) {
    if (!isValidEmail(student.email)) return;

    const firstName = student.name.trim().split(/\s+/)[0] || 'Student';
    const safeName = escapeHtml(firstName);
    const safeCounseling = escapeHtml(student.targetCounseling || 'JoSAA / State Counseling');
    const safeRank = student.examRank ? escapeHtml(student.examRank) : null;

    const html = renderBrandedEmailShell({
      preheader: `Welcome to College Info, ${firstName}! Your free Rank Predictor & counseling account is active.`,
      badgeText: 'Account Created',
      badgeBg: 'rgba(59,130,246,0.22)',
      badgeColor: '#93c5fd',
      headline: `Welcome to College Info, ${firstName}!`,
      bodyHtml: `
        <p style="margin:0 0 16px;font-size:14px;line-height:1.65;color:#334155;">
          Your free student account is now active. You have full access to our live <strong>9-Board Rank &amp; Seat Predictor</strong>, personalized cutoff insights, and priority counseling alerts.
        </p>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin-bottom:20px;font-size:13px;line-height:1.8;">
          <tr><td style="color:#64748b;width:150px;"><strong>Student Name:</strong></td><td style="color:#0f172a;font-weight:700;">${escapeHtml(student.name)}</td></tr>
          <tr><td style="color:#64748b;"><strong>Target Counseling:</strong></td><td style="color:#0f172a;font-weight:700;">${safeCounseling}</td></tr>
          ${safeRank ? `<tr><td style="color:#64748b;"><strong>Saved Rank:</strong></td><td style="color:#2563eb;font-weight:800;">${safeRank}</td></tr>` : ''}
        </table>
        <div style="background:#eff6ff;border-left:4px solid #2563eb;border-radius:8px;padding:12px 14px;margin-bottom:20px;font-size:13px;line-height:1.65;color:#1e293b;">
          <strong>Start exploring right away:</strong><br/>
          1. Check Safe, Moderate &amp; Dream colleges on the <strong>Rank Simulator</strong>.<br/>
          2. Explore 1-on-1 choice-filling &amp; round-by-round <strong>Counseling Plans</strong>.<br/>
          3. Message our mentors anytime on WhatsApp for quick rank guidance.
        </div>
        <table role="presentation" cellspacing="0" cellpadding="0">
          <tr>
            <td style="padding-right:10px;padding-bottom:8px;">
              <a href="https://collegeinfo.app/simulator" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:12px 18px;border-radius:10px;">
                Open Rank Predictor
              </a>
            </td>
            <td style="padding-bottom:8px;">
              <a href="https://collegeinfo.app/courses" style="display:inline-block;background:#0f172a;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:12px 18px;border-radius:10px;">
                View Counseling Plans
              </a>
            </td>
          </tr>
        </table>
      `,
    });

    await this.emailQueue.enqueue('welcome_email', {
      to: student.email.trim(),
      toName: student.name,
      subject: `Welcome to College Info, ${firstName}! Your Rank Predictor is Unlocked`,
      html,
      text: `Hi ${firstName}, welcome to College Info! Your free student account is active. Open the Rank Predictor at https://collegeinfo.app/simulator or message us on WhatsApp +91 94163 41454.`,
    });

    this.logger.log(`Queued welcome email for ${student.email}`);
  }

  async sendVerificationOtpEmail(input: { name: string; email: string; otp: string }) {
    if (!isValidEmail(input.email)) {
      throw new BadRequestException('Please enter a valid email address.');
    }

    const firstName = input.name.trim().split(/\s+/)[0] || 'Student';
    const safeOtp = escapeHtml(input.otp);

    const html = renderBrandedEmailShell({
      preheader: `Your College Info verification code is ${input.otp} (valid for 10 minutes).`,
      badgeText: 'Email Verification',
      badgeBg: 'rgba(59,130,246,0.22)',
      badgeColor: '#93c5fd',
      headline: `Verify your email, ${firstName}`,
      bodyHtml: `
        <p style="margin:0 0 16px;font-size:14px;line-height:1.65;color:#334155;">
          Enter this 6-digit verification code to create your free <strong>College Info</strong> student account and unlock the 9-Board Rank Predictor:
        </p>
        <div style="background:#f8fafc;border:2px dashed #2563eb;border-radius:14px;padding:18px;margin-bottom:20px;text-align:center;">
          <div style="font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#64748b;margin-bottom:6px;">
            One-Time Verification Code
          </div>
          <div style="font-size:32px;font-weight:900;letter-spacing:8px;color:#0f172a;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">
            ${safeOtp}
          </div>
          <div style="font-size:11px;color:#64748b;margin-top:6px;">
            Expires in 10 minutes. Do not share this code with anyone.
          </div>
        </div>
        <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">
          If you did not request this code, you can safely ignore this email.
        </p>
      `,
    });

    const result = await this.sendEmail({
      to: input.email.trim(),
      toName: input.name.trim(),
      subject: `${input.otp} is your College Info verification code`,
      html,
      text: `Hi ${firstName}, your College Info verification code is ${input.otp}. It expires in 10 minutes.`,
    });

    if (!result.sent) {
      throw new BadRequestException(
        result.error || 'Unable to send verification email right now. Please try again.',
      );
    }

    this.logger.log(`Sent OTP verification email to ${input.email}`);
  }

  async sendPasswordResetOtpEmail(input: { name: string; email: string; otp: string }) {
    if (!isValidEmail(input.email)) {
      throw new BadRequestException('Please enter a valid email address.');
    }

    const firstName = input.name.trim().split(/\s+/)[0] || 'Student';
    const safeOtp = escapeHtml(input.otp);

    const html = renderBrandedEmailShell({
      preheader: `Your College Info password reset code is ${input.otp} (valid for 10 minutes).`,
      badgeText: 'Password Reset',
      badgeBg: 'rgba(245,158,11,0.22)',
      badgeColor: '#fcd34d',
      headline: `Reset your password, ${firstName}`,
      bodyHtml: `
        <p style="margin:0 0 16px;font-size:14px;line-height:1.65;color:#334155;">
          Use this 6-digit verification code to set a new password for your <strong>College Info</strong> account:
        </p>
        <div style="background:#f8fafc;border:2px dashed #2563eb;border-radius:14px;padding:18px;margin-bottom:20px;text-align:center;">
          <div style="font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#64748b;margin-bottom:6px;">
            Password Reset Code
          </div>
          <div style="font-size:32px;font-weight:900;letter-spacing:8px;color:#0f172a;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">
            ${safeOtp}
          </div>
          <div style="font-size:11px;color:#64748b;margin-top:6px;">
            Expires in 10 minutes. Do not share this code with anyone.
          </div>
        </div>
        <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">
          If you did not request a password reset, you can safely ignore this email.
        </p>
      `,
    });

    const result = await this.sendEmail({
      to: input.email.trim(),
      toName: input.name.trim(),
      subject: `${input.otp} is your College Info password reset code`,
      html,
      text: `Hi ${firstName}, your College Info password reset code is ${input.otp}. It expires in 10 minutes.`,
    });

    if (!result.sent) {
      throw new BadRequestException(
        result.error || 'Unable to send password reset email right now.',
      );
    }

    this.logger.log(`Sent password reset OTP email to ${input.email}`);
  }

  async sendAdminOtpEmail(input: { name: string; email: string; otp: string }) {
    if (!isValidEmail(input.email)) {
      throw new BadRequestException('Invalid admin email address.');
    }

    const safeOtp = escapeHtml(input.otp);
    const html = renderBrandedEmailShell({
      preheader: `Your College Info Admin 2FA login code is ${input.otp}.`,
      badgeText: 'Admin 2FA Security',
      badgeBg: 'rgba(239,68,68,0.22)',
      badgeColor: '#fca5a5',
      headline: 'Admin Panel Login Verification',
      bodyHtml: `
        <p style="margin:0 0 16px;font-size:14px;line-height:1.65;color:#334155;">
          A sign-in attempt was made for the <strong>College Info Admin Command Center</strong>. Enter this 6-digit security code to continue:
        </p>
        <div style="background:#f8fafc;border:2px dashed #dc2626;border-radius:14px;padding:18px;margin-bottom:20px;text-align:center;">
          <div style="font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#64748b;margin-bottom:6px;">
            Admin 2FA Code
          </div>
          <div style="font-size:32px;font-weight:900;letter-spacing:8px;color:#0f172a;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">
            ${safeOtp}
          </div>
          <div style="font-size:11px;color:#64748b;margin-top:6px;">
            Expires in 10 minutes. Never share this code.
          </div>
        </div>
      `,
    });

    const result = await this.sendEmail({
      to: input.email.trim(),
      toName: input.name.trim(),
      subject: `${input.otp} — College Info Admin Login Code`,
      html,
      text: `College Info Admin 2FA code: ${input.otp}. Valid for 10 minutes.`,
    });

    if (!result.sent) {
      throw new BadRequestException(result.error || 'Unable to send admin OTP email.');
    }
    this.logger.log(`Sent Admin 2FA OTP email to ${input.email}`);
  }

  async getStats() {
    const [cfg, leads, enrollments, students, queueDepth] = await Promise.all([
      this.resolveConfig(),
      this.prisma.lead.findMany({ select: { email: true } }),
      this.prisma.enrollment.findMany({
        select: { email: true, paymentStatus: true },
      }),
      this.prisma.user.findMany({
        where: { role: 'STUDENT' },
        select: { email: true },
      }),
      this.emailQueue.getQueueDepth(),
    ]);

    const leadEmails = new Set(
      [...leads, ...students].map((l) => l.email?.trim().toLowerCase()).filter(isValidEmail),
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
      queuedCount: queueDepth.queuedCount,
      queueBackend: queueDepth.backend,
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

    const recipientNames = new Map<string, string>();
    if (payload.audience === 'custom') {
      for (const part of (payload.customEmails || '').split(/[\s,;]+/)) {
        const clean = part.trim().toLowerCase();
        if (isValidEmail(clean) && !recipientNames.has(clean)) {
          recipientNames.set(clean, '');
        }
      }
    } else {
      if (payload.audience === 'all' || payload.audience === 'leads') {
        const [leads, students] = await Promise.all([
          this.prisma.lead.findMany({ select: { email: true, name: true } }),
          this.prisma.user.findMany({
            where: { role: 'STUDENT' },
            select: { email: true, name: true },
          }),
        ]);
        for (const l of [...leads, ...students]) {
          if (isValidEmail(l.email)) {
            const addr = l.email.trim().toLowerCase();
            if (!recipientNames.has(addr)) recipientNames.set(addr, l.name?.trim() || '');
          }
        }
      }
      if (payload.audience === 'all' || payload.audience === 'enrolled') {
        const enrollments = await this.prisma.enrollment.findMany({
          select: { email: true, studentName: true },
        });
        for (const e of enrollments) {
          if (isValidEmail(e.email)) {
            const addr = e.email.trim().toLowerCase();
            if (!recipientNames.has(addr) || !recipientNames.get(addr)) {
              recipientNames.set(addr, e.studentName?.trim() || '');
            }
          }
        }
      }
    }

    const list = Array.from(recipientNames.entries());
    if (list.length === 0) {
      throw new BadRequestException('No valid candidate email addresses found for this audience.');
    }

    const safeBody = escapeHtml(payload.body.trim()).replace(/\n/g, '<br/>');
    const ctaUrl =
      payload.ctaUrl && /^https?:\/\//i.test(payload.ctaUrl.trim())
        ? payload.ctaUrl.trim()
        : 'https://collegeinfo.app/courses';
    const ctaText = escapeHtml(payload.ctaText?.trim() || 'Explore Counseling Plans');

    let sentCount = 0;
    let failedCount = 0;
    const errors: string[] = [];

    for (const [to, name] of list) {
      const greeting = name ? `Hi <strong>${escapeHtml(name)}</strong>,` : 'Hi Aspirant,';
      const html = renderBrandedEmailShell({
        preheader: payload.headline.trim(),
        badgeText: 'Official Update',
        badgeBg: 'rgba(56,189,248,0.2)',
        badgeColor: '#7dd3fc',
        headline: payload.headline.trim(),
        isPromotional: true,
        bodyHtml: `
          <p style="margin:0 0 12px;font-size:14px;color:#334155;">${greeting}</p>
          <p style="margin:0 0 22px;font-size:14px;line-height:1.7;color:#334155;">${safeBody}</p>
          <table role="presentation" cellspacing="0" cellpadding="0">
            <tr>
              <td style="padding-right:10px;padding-bottom:8px;">
                <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;background:linear-gradient(135deg,#2563eb,#06b6d4);color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:12px 20px;border-radius:10px;">
                  ${ctaText}
                </a>
              </td>
              <td style="padding-bottom:8px;">
                <a href="https://wa.me/919416341454" style="display:inline-block;background:#f1f5f9;border:1px solid #cbd5e1;color:#0f172a;text-decoration:none;font-weight:700;font-size:13px;padding:12px 18px;border-radius:10px;">
                  Chat on WhatsApp
                </a>
              </td>
            </tr>
          </table>
        `,
      });
      await this.emailQueue.enqueue('promotional_campaign', {
        to,
        toName: name || undefined,
        subject: payload.subject.trim(),
        html,
        text: `${name ? `Hi ${name},` : 'Hi Aspirant,'}\n\n${payload.headline.trim()}\n\n${payload.body.trim()}\n\n${ctaUrl}`,
      });
      sentCount++;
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
