import { ConflictException, forwardRef, Inject, Injectable, Logger, NotFoundException, Optional, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { EmailService } from '../email/email.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { getJwtSecret } from './jwt-secret.js';

export interface RegisterStudentInput {
  name: string;
  email: string;
  phone: string;
  password: string;
  examRank?: string;
  targetCounseling?: string;
  homeState?: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    @Optional() @Inject(forwardRef(() => EmailService)) private readonly emailService?: EmailService,
  ) {}

  private toPublicUser(user: {
    id: string;
    email: string;
    name: string;
    role: string;
    phone?: string | null;
    examRank?: string | null;
    targetCounseling?: string | null;
    homeState?: string | null;
  }) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      phone: user.phone ?? null,
      examRank: user.examRank ?? null,
      targetCounseling: user.targetCounseling ?? null,
      homeState: user.homeState ?? null,
    };
  }

  private async signUserToken(user: { id: string; email: string; role: string; name: string }) {
    const payload = { sub: user.id, email: user.email, role: user.role, name: user.name };
    return this.jwtService.signAsync(payload, {
      secret: getJwtSecret(),
      expiresIn: '7d',
    });
  }

  async registerStudent(input: RegisterStudentInput) {
    const normalizedEmail = input.email.trim().toLowerCase();
    const cleanPhone = input.phone.trim();
    const cleanName = input.name.trim();
    const cleanRank = input.examRank?.trim() || null;
    const cleanCounseling = input.targetCounseling?.trim() || 'JOSAA';
    const cleanHomeState = input.homeState?.trim() || null;

    const existing = await this.prisma.user.findFirst({
      where: {
        email: {
          equals: normalizedEmail,
          mode: 'insensitive',
        },
      },
    });
    if (existing) {
      throw new ConflictException('An account with this email already exists. Please sign in.');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        name: cleanName,
        phone: cleanPhone,
        examRank: cleanRank,
        targetCounseling: cleanCounseling,
        homeState: cleanHomeState,
        passwordHash,
        role: 'STUDENT',
      },
    });

    // Record student in Lead table for counselor follow-up & email retargeting
    const existingLead = await this.prisma.lead.findFirst({
      where: {
        OR: [
          { email: { equals: normalizedEmail, mode: 'insensitive' } },
          { phone: cleanPhone },
        ],
      },
    });
    if (!existingLead) {
      await this.prisma.lead.create({
        data: {
          name: cleanName,
          phone: cleanPhone,
          email: normalizedEmail,
          examRank: cleanRank ?? undefined,
          targetCounseling: cleanCounseling,
          message: cleanHomeState
            ? `Registered Student Account (Home State: ${cleanHomeState})`
            : 'Registered Student Account',
        },
      });
    } else {
      await this.prisma.lead.update({
        where: { id: existingLead.id },
        data: {
          email: existingLead.email || normalizedEmail,
          examRank: cleanRank || existingLead.examRank,
          targetCounseling: cleanCounseling || existingLead.targetCounseling,
        },
      });
    }

    const accessToken = await this.signUserToken(user);

    // Queue branded welcome email non-blocking
    if (this.emailService) {
      this.emailService
        .sendWelcomeEmail({
          name: user.name,
          email: user.email,
          examRank: user.examRank,
          targetCounseling: user.targetCounseling,
        })
        .catch((err) => this.logger.warn(`Welcome email failed: ${err}`));
    }

    return {
      accessToken,
      user: this.toPublicUser(user),
    };
  }

  async login(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: {
        email: {
          equals: normalizedEmail,
          mode: 'insensitive',
        },
      },
    });
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const accessToken = await this.signUserToken(user);

    return {
      accessToken,
      user: this.toPublicUser(user),
    };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    return this.toPublicUser(user);
  }

  async updateProfile(
    userId: string,
    patch: { examRank?: string; targetCounseling?: string; homeState?: string; phone?: string },
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(patch.examRank !== undefined ? { examRank: patch.examRank.trim() || null } : {}),
        ...(patch.targetCounseling !== undefined
          ? { targetCounseling: patch.targetCounseling.trim() || null }
          : {}),
        ...(patch.homeState !== undefined ? { homeState: patch.homeState.trim() || null } : {}),
        ...(patch.phone !== undefined ? { phone: patch.phone.trim() || null } : {}),
      },
    });

    return this.toPublicUser(updated);
  }

  async listStudentsAdmin() {
    const students = await this.prisma.user.findMany({
      where: { role: 'STUDENT' },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        examRank: true,
        targetCounseling: true,
        homeState: true,
        createdAt: true,
      },
    });
    return students;
  }
}
