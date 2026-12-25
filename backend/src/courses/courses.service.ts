import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export interface CoursePayload {
  platformId?: string | null;
  slug: string;
  title: string;
  subtitle: string;
  priceInr: number;
  originalPriceInr: number;
  badge?: string | null;
  featuresJson: string;
  thumbnailStyle?: string;
  previewVideoUrl?: string | null;
  isFeatured?: boolean;
  isActive?: boolean;
  sortOrder?: number;
}

@Injectable()
export class CoursesService {
  constructor(private readonly prisma: PrismaService) {}

  findPublic() {
    return this.prisma.course.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: { platform: true },
    });
  }

  async findBySlug(slug: string) {
    const course = await this.prisma.course.findUnique({
      where: { slug },
      include: { platform: true },
    });
    if (!course) throw new NotFoundException('Course not found');
    return course;
  }

  findAllAdmin() {
    return this.prisma.course.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: {
        platform: true,
        _count: { select: { enrollments: true } },
      },
    });
  }

  create(data: CoursePayload) {
    return this.prisma.course.create({
      data: {
        platformId: data.platformId ?? null,
        slug: data.slug,
        title: data.title,
        subtitle: data.subtitle,
        priceInr: data.priceInr,
        originalPriceInr: data.originalPriceInr,
        badge: data.badge ?? null,
        featuresJson: data.featuresJson,
        thumbnailStyle: data.thumbnailStyle ?? 'josaa',
        previewVideoUrl: data.previewVideoUrl ?? null,
        isFeatured: data.isFeatured ?? false,
        isActive: data.isActive ?? true,
        sortOrder: data.sortOrder ?? 99,
      },
      include: { platform: true },
    });
  }

  async update(id: string, data: Partial<CoursePayload>) {
    const existing = await this.prisma.course.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Course not found');
    return this.prisma.course.update({
      where: { id },
      data,
      include: { platform: true },
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.course.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Course not found');
    return this.prisma.course.delete({ where: { id } });
  }
}
