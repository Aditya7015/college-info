import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as crypto from 'node:crypto';
import { phoneLookupVariants } from '../auth/phone.util.js';
import { EmailService } from '../email/email.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { WhatsappService } from '../whatsapp/whatsapp.service.js';

@Injectable()
export class EnrollmentsService {
  private readonly logger = new Logger(EnrollmentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly whatsappService: WhatsappService,
    private readonly emailService: EmailService,
  ) {}

  private async resolveRazorpayCreds() {
    const rows = await this.prisma.siteSetting.findMany({
      where: {
        key: {
          in: ['razorpay_key_id', 'razorpay_key_secret', 'razorpay_webhook_secret'],
        },
      },
    });
    const map = Object.fromEntries(rows.map((r) => [r.key, r.value.trim()]));

    const keyId = process.env.RAZORPAY_KEY_ID?.trim() || map.razorpay_key_id || '';
    const keySecret =
      process.env.RAZORPAY_KEY_SECRET?.trim() || map.razorpay_key_secret || '';
    const webhookSecret =
      process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || map.razorpay_webhook_secret || '';

    return {
      keyId,
      keySecret,
      webhookSecret,
      enabled: Boolean(keyId && keySecret),
      mode: keyId.startsWith('rzp_live_') ? 'live' : keyId ? 'test' : 'upi',
    };
  }

  async getPaymentConfig() {
    const creds = await this.resolveRazorpayCreds();
    return {
      razorpayEnabled: creds.enabled,
      mode: creds.mode,
    };
  }

  private async createRazorpayOrder(params: {
    keyId: string;
    keySecret: string;
    amountInr: number;
    receipt: string;
    notes: Record<string, string>;
  }) {
    const auth = Buffer.from(`${params.keyId}:${params.keySecret}`).toString('base64');
    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        amount: Math.round(params.amountInr * 100),
        currency: 'INR',
        receipt: params.receipt,
        notes: params.notes,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      this.logger.warn(`Razorpay order creation failed (${res.status}): ${errBody}`);
      throw new BadRequestException('Failed to initialize Razorpay order');
    }

    return (await res.json()) as {
      id: string;
      amount: number;
      currency: string;
      receipt: string;
    };
  }

  async create(data: {
    studentName: string;
    email: string;
    phone: string;
    examRank?: string;
    category?: string;
    courseId: string;
    utrNumber?: string;
    notes?: string;
  }) {
    const course = await this.prisma.course.findUnique({
      where: { id: data.courseId },
    });
    if (!course || !course.isActive) {
      throw new NotFoundException('Course not found');
    }

    const [vpaSetting, nameSetting, rzp] = await Promise.all([
      this.prisma.siteSetting.findUnique({ where: { key: 'upi_vpa' } }),
      this.prisma.siteSetting.findUnique({ where: { key: 'upi_name' } }),
      this.resolveRazorpayCreds(),
    ]);

    const vpa = vpaSetting?.value ?? 'collegeinfo@upi';
    const merchantName = nameSetting?.value ?? 'College Info Counseling';

    const enrollment = await this.prisma.enrollment.create({
      data: {
        studentName: data.studentName,
        email: data.email,
        phone: data.phone,
        examRank: data.examRank,
        category: data.category ?? 'GENERAL',
        courseId: course.id,
        amountPaidInr: course.priceInr,
        utrNumber: data.utrNumber,
        paymentStatus: 'PENDING',
        notes: data.notes,
      },
      include: { course: true },
    });

    let razorpayOrder: {
      orderId: string;
      amount: number;
      currency: string;
      keyId: string;
      name: string;
      description: string;
      mode: string;
    } | null = null;

    if (rzp.enabled) {
      const order = await this.createRazorpayOrder({
        keyId: rzp.keyId,
        keySecret: rzp.keySecret,
        amountInr: course.priceInr,
        receipt: enrollment.id,
        notes: {
          enrollmentId: enrollment.id,
          courseSlug: course.slug,
          courseTitle: course.title,
          studentName: data.studentName,
          email: data.email,
          phone: data.phone,
        },
      });

      await this.prisma.enrollment.update({
        where: { id: enrollment.id },
        data: {
          notes: [data.notes, `rzp_order:${order.id}`].filter(Boolean).join(' | '),
        },
      });

      razorpayOrder = {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: rzp.keyId,
        name: 'College Info Counseling',
        description: course.title,
        mode: rzp.mode,
      };
    }

    const upiUri = `upi://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(
      merchantName,
    )}&am=${course.priceInr}&cu=INR&tn=${encodeURIComponent(
      `CI-${enrollment.id.slice(-6).toUpperCase()}`,
    )}`;

    return {
      enrollment,
      paymentMethod: razorpayOrder ? 'razorpay' : 'upi',
      razorpay: razorpayOrder,
      upi: {
        vpa,
        merchantName,
        amount: course.priceInr,
        upiUri,
        reference: `CI-${enrollment.id.slice(-6).toUpperCase()}`,
      },
    };
  }

  async verifyRazorpayPayment(
    id: string,
    payload: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    },
  ) {
    const existing = await this.prisma.enrollment.findUnique({
      where: { id },
      include: { course: true },
    });
    if (!existing) throw new NotFoundException('Enrollment not found');
    if (existing.paymentStatus === 'VERIFIED') {
      if (existing.utrNumber === payload.razorpay_payment_id) {
        return { verified: true, enrollment: existing };
      }
      throw new BadRequestException('Enrollment is already verified');
    }

    if (
      existing.notes?.includes('rzp_order:') &&
      !existing.notes.includes(`rzp_order:${payload.razorpay_order_id}`)
    ) {
      throw new BadRequestException('Razorpay order does not match this enrollment');
    }

    const creds = await this.resolveRazorpayCreds();
    if (!creds.enabled) {
      throw new BadRequestException('Razorpay is not configured on the server');
    }

    const expectedSig = crypto
      .createHmac('sha256', creds.keySecret)
      .update(`${payload.razorpay_order_id}|${payload.razorpay_payment_id}`)
      .digest('hex');

    const a = Buffer.from(expectedSig, 'utf8');
    const b = Buffer.from(payload.razorpay_signature, 'utf8');
    let signatureValid = a.length === b.length && crypto.timingSafeEqual(a, b);

    // Fallback: if multiple Razorpay secrets exist under the same Key ID,
    // verify the payment directly against Razorpay's Payments API.
    if (!signatureValid) {
      try {
        const auth = Buffer.from(`${creds.keyId}:${creds.keySecret}`).toString('base64');
        const res = await fetch(
          `https://api.razorpay.com/v1/payments/${encodeURIComponent(payload.razorpay_payment_id)}`,
          {
            headers: { Authorization: `Basic ${auth}` },
            signal: AbortSignal.timeout(10000),
          },
        );
        if (res.ok) {
          const payment = (await res.json()) as {
            id?: string;
            order_id?: string;
            status?: string;
            amount?: number;
            currency?: string;
          };
          const expectedPaise = Math.round(existing.amountPaidInr * 100);
          if (
            payment.id === payload.razorpay_payment_id &&
            payment.order_id === payload.razorpay_order_id &&
            payment.amount === expectedPaise &&
            payment.currency === 'INR' &&
            (payment.status === 'captured' || payment.status === 'authorized')
          ) {
            signatureValid = true;
          }
        }
      } catch {
        // fall through to BadRequestException below
      }
    }

    if (!signatureValid) {
      throw new BadRequestException('Invalid Razorpay payment signature');
    }

    const updated = await this.prisma.enrollment.update({
      where: { id },
      data: {
        paymentStatus: 'VERIFIED',
        utrNumber: payload.razorpay_payment_id,
        notes: [
          existing.notes,
          `rzp_paid:${payload.razorpay_payment_id}`,
        ]
          .filter(Boolean)
          .join(' | '),
      },
      include: { course: true },
    });

    void this.whatsappService.sendEnrollmentWelcome(updated).catch(() => {});
    void this.emailService.sendEnrollmentConfirmation(updated).catch(() => {});
    void this.markMatchingLeadsConverted(updated.email, updated.phone).catch(() => {});

    return { verified: true, enrollment: updated };
  }

  async handleRazorpayWebhook(signature: string | undefined, rawBody: string, body: any) {
    const creds = await this.resolveRazorpayCreds();
    const secret = creds.webhookSecret || creds.keySecret;
    if (!secret || !signature) {
      throw new UnauthorizedException('Missing Razorpay webhook signature');
    }

    const expected = crypto
      .createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex');
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(signature, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      throw new UnauthorizedException('Invalid Razorpay webhook signature');
    }

    const event = body?.event as string | undefined;
    const paymentEntity = body?.payload?.payment?.entity;
    const orderEntity = body?.payload?.order?.entity;
    const enrollmentId =
      paymentEntity?.notes?.enrollmentId ||
      orderEntity?.receipt ||
      null;
    const paymentId = paymentEntity?.id ?? null;

    if (
      enrollmentId &&
      (event === 'payment.captured' || event === 'order.paid')
    ) {
      const existing = await this.prisma.enrollment.findUnique({
        where: { id: enrollmentId },
      });
      const paidAmount =
        typeof paymentEntity?.amount === 'number'
          ? paymentEntity.amount
          : orderEntity?.amount_paid;
      const expectedPaise = existing ? Math.round(existing.amountPaidInr * 100) : 0;
      if (existing && (typeof paidAmount !== 'number' || paidAmount === expectedPaise)) {
        const updated = await this.prisma.enrollment.update({
          where: { id: enrollmentId },
          data: {
            paymentStatus: 'VERIFIED',
            utrNumber: paymentId ?? existing.utrNumber,
          },
          include: { course: true },
        });
        void this.whatsappService.sendEnrollmentWelcome(updated).catch(() => {});
        void this.emailService.sendEnrollmentConfirmation(updated).catch(() => {});
        return { matched: true, enrollmentId };
      }
    }

    return { matched: false, event };
  }

  async submitUtr(id: string, utrNumber: string) {
    const existing = await this.prisma.enrollment.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Enrollment not found');
    if (existing.paymentStatus === 'VERIFIED') {
      throw new BadRequestException('Enrollment is already verified');
    }
    const cleanUtr = utrNumber.trim();
    if (cleanUtr.length < 6 || cleanUtr.length > 50) {
      throw new BadRequestException('Invalid UTR reference number');
    }
    return this.prisma.enrollment.update({
      where: { id },
      data: { utrNumber: cleanUtr, paymentStatus: 'PENDING' },
      include: { course: true },
    });
  }

  async getStatus(id: string) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id },
      include: { course: { select: { title: true, slug: true } } },
    });
    if (!enrollment) throw new NotFoundException('Enrollment not found');
    return {
      id: enrollment.id,
      paymentStatus: enrollment.paymentStatus,
      amountPaidInr: enrollment.amountPaidInr,
      courseTitle: enrollment.course.title,
      createdAt: enrollment.createdAt,
    };
  }

  findAllAdmin() {
    return this.prisma.enrollment.findMany({
      orderBy: { createdAt: 'desc' },
      include: { course: { include: { platform: true } } },
    });
  }

  async updateStatus(id: string, paymentStatus: string) {
    const existing = await this.prisma.enrollment.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Enrollment not found');
    const updated = await this.prisma.enrollment.update({
      where: { id },
      data: { paymentStatus },
      include: { course: true },
    });
    if (paymentStatus === 'VERIFIED') {
      void this.whatsappService.sendEnrollmentWelcome(updated).catch(() => {});
      void this.emailService.sendEnrollmentConfirmation(updated).catch(() => {});
      void this.markMatchingLeadsConverted(updated.email, updated.phone).catch(() => {});
    }
    return updated;
  }

  private async markMatchingLeadsConverted(email?: string | null, phone?: string | null) {
    const cleanEmail = email?.trim().toLowerCase();
    const phoneVariants = phone?.trim() ? phoneLookupVariants(phone.trim()) : [];
    const orConditions: Array<Record<string, unknown>> = [];
    if (cleanEmail) {
      orConditions.push({ email: { equals: cleanEmail, mode: 'insensitive' } });
    }
    if (phoneVariants.length > 0) {
      orConditions.push({ phone: { in: phoneVariants } });
    }
    if (orConditions.length === 0) return;

    await this.prisma.lead.updateMany({
      where: {
        OR: orConditions as never,
        status: { not: 'CONVERTED' },
      },
      data: { status: 'CONVERTED' },
    });
  }

  async handleUpiWebhook(utrNumber: string, status: 'VERIFIED' | 'FAILED') {
    const enrollment = await this.prisma.enrollment.findFirst({
      where: { utrNumber },
    });
    if (!enrollment) {
      return { matched: false };
    }
    const updated = await this.prisma.enrollment.update({
      where: { id: enrollment.id },
      data: { paymentStatus: status === 'VERIFIED' ? 'VERIFIED' : 'REJECTED' },
      include: { course: true },
    });
    if (status === 'VERIFIED') {
      void this.whatsappService.sendEnrollmentWelcome(updated).catch(() => {});
      void this.emailService.sendEnrollmentConfirmation(updated).catch(() => {});
    }
    return { matched: true, enrollment: updated };
  }
}
