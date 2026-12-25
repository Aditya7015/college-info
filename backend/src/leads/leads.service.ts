import { Injectable, NotFoundException } from '@nestjs/common';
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
    return this.prisma.lead.create({
      data: {
        name: data.name,
        phone: data.phone,
        email: data.email,
        examRank: data.examRank,
        targetCounseling: data.targetCounseling,
        message: data.message,
      },
    });
  }

  findAllAdmin() {
    return this.prisma.lead.findMany({
      orderBy: { createdAt: 'desc' },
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
