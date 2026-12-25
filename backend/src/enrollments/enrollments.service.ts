import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class EnrollmentsService {
  constructor(private readonly prisma: PrismaService) {}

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
    if (!course) throw new NotFoundException('Course not found');

    const vpaSetting = await this.prisma.siteSetting.findUnique({
      where: { key: 'upi_vpa' },
    });
    const nameSetting = await this.prisma.siteSetting.findUnique({
      where: { key: 'upi_name' },
    });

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

    const upiUri = `upi://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(
      merchantName,
    )}&am=${course.priceInr}&cu=INR&tn=${encodeURIComponent(
      `CI-${enrollment.id.slice(-6).toUpperCase()}`,
    )}`;

    return {
      enrollment,
      upi: {
        vpa,
        merchantName,
        amount: course.priceInr,
        upiUri,
        reference: `CI-${enrollment.id.slice(-6).toUpperCase()}`,
      },
    };
  }

  async submitUtr(id: string, utrNumber: string) {
    const existing = await this.prisma.enrollment.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Enrollment not found');
    return this.prisma.enrollment.update({
      where: { id },
      data: { utrNumber, paymentStatus: 'PENDING' },
      include: { course: true },
    });
  }

  async getStatus(id: string) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id },
      include: { course: true },
    });
    if (!enrollment) throw new NotFoundException('Enrollment not found');
    return enrollment;
  }

  findAllAdmin() {
    return this.prisma.enrollment.findMany({
      orderBy: { createdAt: 'desc' },
      include: { course: true },
    });
  }

  async updateStatus(id: string, paymentStatus: string) {
    const existing = await this.prisma.enrollment.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Enrollment not found');
    return this.prisma.enrollment.update({
      where: { id },
      data: { paymentStatus },
      include: { course: true },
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
    });
    return { matched: true, enrollment: updated };
  }
}
