import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export interface PlatformPayload {
  slug: string;
  name: string;
  shortTag: string;
  badgeText: string;
  description: string;
  eligibility: string;
  timelineJson?: string;
  accentColor?: string;
  isActive?: boolean;
  sortOrder?: number;
}

@Injectable()
export class PlatformsService {
  constructor(private readonly prisma: PrismaService) {}

  findPublic() {
    return this.prisma.counselingPlatform.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: {
        courses: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });
  }

  findAllAdmin() {
    return this.prisma.counselingPlatform.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: { _count: { select: { courses: true } } },
    });
  }

  create(data: PlatformPayload) {
    return this.prisma.counselingPlatform.create({
      data: {
        slug: data.slug,
        name: data.name,
        shortTag: data.shortTag,
        badgeText: data.badgeText,
        description: data.description,
        eligibility: data.eligibility,
        timelineJson: data.timelineJson ?? '[]',
        accentColor: data.accentColor ?? '#3B82F6',
        isActive: data.isActive ?? true,
        sortOrder: data.sortOrder ?? 99,
      },
    });
  }

  async update(id: string, data: Partial<PlatformPayload>) {
    const existing = await this.prisma.counselingPlatform.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Platform not found');
    return this.prisma.counselingPlatform.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.counselingPlatform.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Platform not found');
    return this.prisma.counselingPlatform.delete({ where: { id } });
  }
}
