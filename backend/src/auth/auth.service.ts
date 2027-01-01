import {
  BadRequestException,
  ConflictException,
  forwardRef,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { EmailService } from '../email/email.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { WhatsappService } from '../whatsapp/whatsapp.service.js';
import { getJwtSecret } from './jwt-secret.js';
import { OtpStoreService } from './otp-store.service.js';
import {
  normalizePhone,
  parseOptionalRank,
  phoneLookupVariants,
  validatePasswordStrength,
} from './phone.util.js';

export interface SendOtpInput {
  name: string;
  email: string;
  phone: string;
}

export interface RegisterStudentInput {
  name: string;
  email: string;
  phone: string;
  password: string;
  otp: string;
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
    @Optional() private readonly otpStore?: OtpStoreService,
    @Optional() @Inject(forwardRef(() => WhatsappService)) private readonly whatsappService?: WhatsappService,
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

  private async ensureNoDuplicateUser(normalizedEmail: string, normalizedPhone: string) {
    const existingByEmail = await this.prisma.user.findFirst({
      where: {
        email: {
          equals: normalizedEmail,
          mode: 'insensitive',
        },
      },
      select: { id: true },
    });
    if (existingByEmail) {
      throw new ConflictException(
        'An account with this email already exists. Please sign in instead.',
      );
    }

    const phoneVariants = phoneLookupVariants(normalizedPhone);
    const existingByPhone = await this.prisma.user.findFirst({
      where: {
        phone: { in: phoneVariants },
      },
      select: { id: true },
    });
    if (existingByPhone) {
      throw new ConflictException(
        'An account with this mobile number already exists. Please sign in instead.',
      );
    }
  }

  async sendSignupOtp(input: SendOtpInput) {
    const cleanName = input.name.trim();
    if (cleanName.length < 2) {
      throw new BadRequestException('Please enter your full name.');
    }
    const normalizedEmail = input.email.trim().toLowerCase();
    const normalizedPhone = normalizePhone(input.phone);

    await this.ensureNoDuplicateUser(normalizedEmail, normalizedPhone);

    if (!this.otpStore || (!this.emailService && !this.whatsappService)) {
      throw new BadRequestException('OTP service is unavailable right now.');
    }

    const issued = await this.otpStore.issueOtp(normalizedEmail, normalizedPhone, cleanName);

    const [emailResult, whatsappResult] = await Promise.allSettled([
      this.emailService
        ? this.emailService.sendVerificationOtpEmail({
            name: cleanName,
            email: normalizedEmail,
            otp: issued.otp,
          })
        : Promise.reject(new Error('Email service unavailable')),
      this.whatsappService
        ? this.whatsappService.sendSignupOtp({
            name: cleanName,
            phone: normalizedPhone,
            otp: issued.otp,
          })
        : Promise.resolve({ sent: false }),
    ]);

    const emailSent = emailResult.status === 'fulfilled';
    const whatsappSent =
      whatsappResult.status === 'fulfilled' && Boolean(whatsappResult.value?.sent);

    if (!emailSent) {
      this.logger.warn(
        `OTP email failed for ${normalizedEmail}: ${
          emailResult.status === 'rejected' ? emailResult.reason?.message : 'unknown'
        }`,
      );
    }
    if (!whatsappSent) {
      this.logger.debug(`OTP WhatsApp not sent for ${normalizedPhone}`);
    }

    if (!emailSent && !whatsappSent) {
      await this.otpStore.deleteRecord(normalizedEmail);
      throw new BadRequestException(
        'Unable to send verification code via Email or WhatsApp right now. Please try again.',
      );
    }

    return {
      sent: true,
      email: normalizedEmail,
      phone: normalizedPhone,
      channels: {
        email: emailSent,
        whatsapp: whatsappSent,
      },
      cooldownSeconds: issued.cooldownSeconds,
      expiresInSeconds: issued.expiresInSeconds,
    };
  }

  async registerStudent(input: RegisterStudentInput) {
    const normalizedEmail = input.email.trim().toLowerCase();
    const normalizedPhone = normalizePhone(input.phone);
    const cleanName = input.name.trim();
    if (cleanName.length < 2) {
      throw new BadRequestException('Please enter your full name.');
    }
    validatePasswordStrength(input.password);
    const cleanRank = parseOptionalRank(input.examRank);
    const cleanCounseling = input.targetCounseling?.trim() || 'JOSAA';
    const cleanHomeState = input.homeState?.trim() || null;

    if (this.otpStore) {
      await this.otpStore.verifyOtp(normalizedEmail, normalizedPhone, input.otp);
    }

    await this.ensureNoDuplicateUser(normalizedEmail, normalizedPhone);

    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        name: cleanName,
        phone: normalizedPhone,
        examRank: cleanRank,
        targetCounseling: cleanCounseling,
        homeState: cleanHomeState,
        passwordHash,
        role: 'STUDENT',
      },
    });

    const phoneVariants = phoneLookupVariants(normalizedPhone);
    const verifiedEnrollment = await this.prisma.enrollment.findFirst({
      where: {
        paymentStatus: 'VERIFIED',
        OR: [
          { email: { equals: normalizedEmail, mode: 'insensitive' } },
          { phone: { in: phoneVariants } },
        ],
      },
      select: { id: true },
    });

    const existingLead = await this.prisma.lead.findFirst({
      where: {
        OR: [
          { email: { equals: normalizedEmail, mode: 'insensitive' } },
          { phone: { in: phoneVariants } },
        ],
      },
    });

    if (!existingLead) {
      await this.prisma.lead.create({
        data: {
          name: cleanName,
          phone: normalizedPhone,
          email: normalizedEmail,
          examRank: cleanRank ?? undefined,
          targetCounseling: cleanCounseling,
          status: verifiedEnrollment ? 'CONVERTED' : 'NEW',
          message: cleanHomeState
            ? `Verified Student Account (Home State: ${cleanHomeState})`
            : 'Verified Student Account',
        },
      });
    } else {
      await this.prisma.lead.update({
        where: { id: existingLead.id },
        data: {
          email: existingLead.email || normalizedEmail,
          phone: normalizedPhone,
          examRank: cleanRank || existingLead.examRank,
          targetCounseling: cleanCounseling || existingLead.targetCounseling,
          ...(verifiedEnrollment ? { status: 'CONVERTED' } : {}),
        },
      });
    }

    const accessToken = await this.signUserToken(user);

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

    if (user.role === 'ADMIN') {
      throw new UnauthorizedException(
        'Admin login requires Email & WhatsApp 2FA verification.',
      );
    }

    const accessToken = await this.signUserToken(user);

    return {
      accessToken,
      user: this.toPublicUser(user),
    };
  }

  async adminSendLoginOtp(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: {
        email: {
          equals: normalizedEmail,
          mode: 'insensitive',
        },
        role: 'ADMIN',
      },
    });
    if (!user) {
      throw new UnauthorizedException('Invalid admin credentials');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid admin credentials');
    }

    if (!this.otpStore || (!this.emailService && !this.whatsappService)) {
      throw new BadRequestException('Admin 2FA OTP service is unavailable.');
    }

    const adminPhone = user.phone?.trim() || '7015872386';
    const issued = await this.otpStore.issueOtp(
      normalizedEmail,
      adminPhone,
      user.name,
      'admin_login',
    );

    const [emailResult, whatsappResult] = await Promise.allSettled([
      this.emailService
        ? this.emailService.sendAdminOtpEmail({
            name: user.name,
            email: normalizedEmail,
            otp: issued.otp,
          })
        : Promise.reject(new Error('Email service unavailable')),
      this.whatsappService
        ? this.whatsappService.sendAdminOtp({
            name: user.name,
            phone: adminPhone,
            otp: issued.otp,
          })
        : Promise.resolve({ sent: false }),
    ]);

    const emailSent = emailResult.status === 'fulfilled';
    const whatsappSent =
      whatsappResult.status === 'fulfilled' && Boolean(whatsappResult.value?.sent);

    if (!emailSent && !whatsappSent) {
      await this.otpStore.deleteRecord(normalizedEmail, 'admin_login');
      throw new BadRequestException(
        'Unable to send Admin 2FA OTP via Email or WhatsApp right now.',
      );
    }

    return {
      otpRequired: true,
      email: normalizedEmail,
      phoneMasked: `******${adminPhone.slice(-4)}`,
      channels: { email: emailSent, whatsapp: whatsappSent },
      cooldownSeconds: issued.cooldownSeconds,
    };
  }

  async adminVerifyLoginOtp(email: string, otp: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: {
        email: {
          equals: normalizedEmail,
          mode: 'insensitive',
        },
        role: 'ADMIN',
      },
    });
    if (!user) {
      throw new UnauthorizedException('Invalid admin credentials');
    }

    const adminPhone = user.phone?.trim() || '7015872386';
    if (this.otpStore) {
      await this.otpStore.verifyOtp(normalizedEmail, adminPhone, otp, 'admin_login');
    }

    const accessToken = await this.signUserToken(user);
    return {
      accessToken,
      user: this.toPublicUser(user),
    };
  }

  async sendForgotPasswordOtp(email: string) {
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
      throw new NotFoundException('No account found with this email address.');
    }

    if (!this.otpStore || (!this.emailService && !this.whatsappService)) {
      throw new BadRequestException('OTP service is unavailable right now.');
    }

    const issued = await this.otpStore.issueOtp(
      normalizedEmail,
      user.phone || '',
      user.name,
      'reset',
    );

    const [emailResult, whatsappResult] = await Promise.allSettled([
      this.emailService
        ? this.emailService.sendPasswordResetOtpEmail({
            name: user.name,
            email: normalizedEmail,
            otp: issued.otp,
          })
        : Promise.reject(new Error('Email service unavailable')),
      this.whatsappService && user.phone
        ? this.whatsappService.sendPasswordResetOtp({
            name: user.name,
            phone: user.phone,
            otp: issued.otp,
          })
        : Promise.resolve({ sent: false }),
    ]);

    const emailSent = emailResult.status === 'fulfilled';
    const whatsappSent =
      whatsappResult.status === 'fulfilled' && Boolean(whatsappResult.value?.sent);

    if (!emailSent && !whatsappSent) {
      await this.otpStore.deleteRecord(normalizedEmail, 'reset');
      throw new BadRequestException(
        'Unable to send password reset code via Email or WhatsApp right now. Please try again.',
      );
    }

    return {
      sent: true,
      email: normalizedEmail,
      channels: { email: emailSent, whatsapp: whatsappSent },
      cooldownSeconds: issued.cooldownSeconds,
      expiresInSeconds: issued.expiresInSeconds,
    };
  }

  async resetPassword(input: { email: string; otp: string; newPassword: string }) {
    validatePasswordStrength(input.newPassword);
    const normalizedEmail = input.email.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: {
        email: {
          equals: normalizedEmail,
          mode: 'insensitive',
        },
      },
    });
    if (!user) {
      throw new NotFoundException('No account found with this email address.');
    }

    if (this.otpStore) {
      await this.otpStore.verifyOtp(normalizedEmail, user.phone || '', input.otp, 'reset', false);
    }

    const isSameAsPrevious = await bcrypt.compare(input.newPassword, user.passwordHash);
    if (isSameAsPrevious) {
      throw new BadRequestException(
        'New password cannot be the same as your previous password. Please create a new password.',
      );
    }

    if (this.otpStore) {
      await this.otpStore.deleteRecord(normalizedEmail, 'reset');
    }

    const passwordHash = await bcrypt.hash(input.newPassword, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    return {
      reset: true,
      message: 'Password updated successfully. You can now sign in with your new password.',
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

    const cleanRank =
      patch.examRank !== undefined ? parseOptionalRank(patch.examRank) : undefined;
    const cleanPhone =
      patch.phone !== undefined ? (patch.phone.trim() ? normalizePhone(patch.phone) : null) : undefined;

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(cleanRank !== undefined ? { examRank: cleanRank } : {}),
        ...(patch.targetCounseling !== undefined
          ? { targetCounseling: patch.targetCounseling.trim() || null }
          : {}),
        ...(patch.homeState !== undefined ? { homeState: patch.homeState.trim() || null } : {}),
        ...(cleanPhone !== undefined ? { phone: cleanPhone } : {}),
      },
    });

    return this.toPublicUser(updated);
  }

  async listStudentsAdmin() {
    const [students, enrollments, leads] = await Promise.all([
      this.prisma.user.findMany({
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
      }),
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
      this.prisma.lead.findMany({
        select: { id: true, email: true, phone: true, status: true },
      }),
    ]);

    return students.map((student) => {
      const sEmail = student.email.trim().toLowerCase();
      const sPhones = student.phone ? phoneLookupVariants(student.phone) : [];

      const matchedEnrollments = enrollments.filter((e) => {
        const eEmail = e.email.trim().toLowerCase();
        const ePhone = e.phone.trim();
        return eEmail === sEmail || sPhones.includes(ePhone);
      });

      const verified = matchedEnrollments.filter((e) => e.paymentStatus === 'VERIFIED');
      const enrolledStatus =
        verified.length > 0
          ? 'VERIFIED'
          : matchedEnrollments.length > 0
            ? 'PENDING'
            : 'NOT_ENROLLED';

      const totalPaidInr = verified.reduce((sum, e) => sum + (e.amountPaidInr || 0), 0);

      const matchedLead = leads.find(
        (l) =>
          l.email?.trim().toLowerCase() === sEmail ||
          (l.phone && sPhones.includes(l.phone.trim())),
      );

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
        ...student,
        leadId: matchedLead?.id ?? null,
        leadStatus: enrolledStatus === 'VERIFIED' ? 'CONVERTED' : matchedLead?.status ?? 'NEW',
        enrolledStatus,
        totalPaidInr,
        enrolledCourses: Array.from(groupedMap.values()),
      };
    });
  }
}
