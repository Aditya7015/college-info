import { Injectable, NotFoundException } from '@nestjs/common';
import { normalizePhone, phoneLookupVariants } from '../auth/phone.util.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class LeadsService {
  constructor(private readonly prisma: PrismaService) {}

  create(data: {
    name: string;
    phone: string;
    email?: string;
    examRank?: string;
    targetCounseling: string;
    message?: string;
  }) {
    let cleanPhone = data.phone.trim();
    try {
      cleanPhone = normalizePhone(cleanPhone);
    } catch {
      // Allow legacy/free-form phone strings on general contact form if international
    }

    return this.prisma.lead.create({
      data: {
        name: data.name.trim(),
        phone: cleanPhone,
        email: data.email?.trim().toLowerCase() || undefined,
        examRank: data.examRank?.trim() || undefined,
        targetCounseling: data.targetCounseling.trim(),
        message: data.message?.trim() || undefined,
      },
    });
  }

  async findAllAdmin() {
    const [leads, enrollments, students] = await Promise.all([
      this.prisma.lead.findMany({ orderBy: { createdAt: 'desc' } }),
      this.prisma.enrollment.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          phone: true,
          paymentStatus: true,
          amountPaidInr: true,
          createdAt: true,
          course: { select: { title: true, slug: true } },
        },
      }),
      this.prisma.user.findMany({
        where: { role: 'STUDENT' },
        select: { email: true, phone: true },
      }),
    ]);

    const studentEmails = new Set(students.map((s) => s.email.toLowerCase()));
    const studentPhones = new Set(
      students.flatMap((s) => (s.phone ? phoneLookupVariants(s.phone) : [])),
    );

    return leads.map((lead) => {
      const leadEmail = lead.email?.trim().toLowerCase() ?? '';
      const leadPhones = lead.phone ? phoneLookupVariants(lead.phone.trim()) : [];

      const matchedEnrollments = enrollments.filter((e) => {
        const eEmail = e.email.trim().toLowerCase();
        const ePhone = e.phone.trim();
        return (
          (leadEmail && eEmail === leadEmail) ||
          leadPhones.includes(ePhone)
        );
      });

      const verifiedEnrollments = matchedEnrollments.filter(
        (e) => e.paymentStatus === 'VERIFIED',
      );
      const enrolledStatus =
        verifiedEnrollments.length > 0
          ? 'VERIFIED'
          : matchedEnrollments.length > 0
            ? 'PENDING'
            : 'NOT_ENROLLED';

      const totalPaidInr = verifiedEnrollments.reduce(
        (sum, e) => sum + (e.amountPaidInr || 0),
        0,
      );

      const hasAccount =
        (leadEmail && studentEmails.has(leadEmail)) ||
        leadPhones.some((p) => studentPhones.has(p));

      const groupedMap = new Map<
        string,
        {
          courseTitle: string;
          paymentStatus: string;
          amountPaidInr: number;
          createdAt: Date;
          count: number;
        }
      >();
      const rankStatus = (s: string) => (s === 'VERIFIED' ? 3 : s === 'PENDING' ? 2 : 1);
      for (const e of matchedEnrollments) {
        const title = e.course?.title || 'Counseling Plan';
        const prev = groupedMap.get(title);
        if (!prev) {
          groupedMap.set(title, {
            courseTitle: title,
            paymentStatus: e.paymentStatus,
            amountPaidInr: e.amountPaidInr,
            createdAt: e.createdAt,
            count: 1,
          });
        } else {
          prev.count += 1;
          if (rankStatus(e.paymentStatus) > rankStatus(prev.paymentStatus)) {
            prev.paymentStatus = e.paymentStatus;
            prev.amountPaidInr = e.amountPaidInr;
          }
        }
      }

      return {
        ...lead,
        status: enrolledStatus === 'VERIFIED' ? 'CONVERTED' : lead.status,
        hasAccount,
        enrolledStatus,
        totalPaidInr,
        enrolledCourses: Array.from(groupedMap.values()),
      };
    });
  }

  async updateStatus(id: string, status: string) {
    const existing = await this.prisma.lead.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Lead not found');
    return this.prisma.lead.update({
      where: { id },
      data: { status },
    });
  }
}
