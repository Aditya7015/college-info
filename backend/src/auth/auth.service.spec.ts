import { BadRequestException, ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service.js';
import { OtpStoreService } from './otp-store.service.js';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: {
    user: {
      findFirst: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
    };
    lead: {
      findFirst: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
    };
    enrollment: {
      findFirst: ReturnType<typeof vi.fn>;
    };
  };
  let jwtService: { signAsync: ReturnType<typeof vi.fn> };
  let emailService: {
    sendWelcomeEmail: ReturnType<typeof vi.fn>;
    sendVerificationOtpEmail: ReturnType<typeof vi.fn>;
    sendPasswordResetOtpEmail: ReturnType<typeof vi.fn>;
    sendAdminOtpEmail: ReturnType<typeof vi.fn>;
  };
  let whatsappService: {
    sendSignupOtp: ReturnType<typeof vi.fn>;
    sendPasswordResetOtp: ReturnType<typeof vi.fn>;
    sendAdminOtp: ReturnType<typeof vi.fn>;
  };
  let otpStore: OtpStoreService;

  beforeEach(() => {
    prisma = {
      user: {
        findFirst: vi.fn(),
        create: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
      },
      lead: {
        findFirst: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
      },
      enrollment: {
        findFirst: vi.fn().mockResolvedValue(null),
      },
    };
    jwtService = {
      signAsync: vi.fn().mockResolvedValue('signed-jwt-token'),
    };
    emailService = {
      sendWelcomeEmail: vi.fn().mockResolvedValue(undefined),
      sendVerificationOtpEmail: vi.fn().mockResolvedValue(undefined),
      sendPasswordResetOtpEmail: vi.fn().mockResolvedValue(undefined),
      sendAdminOtpEmail: vi.fn().mockResolvedValue(undefined),
    };
    whatsappService = {
      sendSignupOtp: vi.fn().mockResolvedValue({ sent: true }),
      sendPasswordResetOtp: vi.fn().mockResolvedValue({ sent: true }),
      sendAdminOtp: vi.fn().mockResolvedValue({ sent: true }),
    };
    otpStore = new OtpStoreService();
    service = new AuthService(
      prisma as never,
      jwtService as unknown as JwtService,
      emailService as never,
      otpStore,
      whatsappService as never,
    );
  });

  it('sends OTP, verifies it, checks duplicate phone/email, creates User + Lead, and sends welcome email', async () => {
    prisma.user.findFirst.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({
      id: 'stu_1',
      email: 'arjun@example.com',
      name: 'Arjun Verma',
      phone: '9876543210',
      examRank: '25000',
      targetCounseling: 'JOSAA',
      homeState: 'Uttar Pradesh',
      role: 'STUDENT',
    });
    prisma.lead.findFirst.mockResolvedValue(null);
    prisma.lead.create.mockResolvedValue({ id: 'lead_1' });

    const otpRes = await service.sendSignupOtp({
      name: 'Arjun Verma',
      email: 'Arjun@Example.com',
      phone: '+91 98765-43210',
    });
    expect(otpRes.sent).toBe(true);
    expect(otpRes.phone).toBe('9876543210');
    expect(otpRes.channels).toEqual({ email: true, whatsapp: true });
    expect(emailService.sendVerificationOtpEmail).toHaveBeenCalledOnce();
    const sentOtp = emailService.sendVerificationOtpEmail.mock.calls[0][0].otp;
    expect(whatsappService.sendSignupOtp).toHaveBeenCalledWith({
      name: 'Arjun Verma',
      phone: '9876543210',
      otp: sentOtp,
    });

    const res = await service.registerStudent({
      name: 'Arjun Verma',
      email: 'Arjun@Example.com',
      phone: '09876543210',
      password: 'Password123',
      otp: sentOtp,
      examRank: '25000',
      targetCounseling: 'JOSAA',
      homeState: 'Uttar Pradesh',
    });

    expect(res.accessToken).toBe('signed-jwt-token');
    expect(res.user.email).toBe('arjun@example.com');
    expect(res.user.phone).toBe('9876543210');
    expect(prisma.lead.create).toHaveBeenCalledOnce();
    expect(emailService.sendWelcomeEmail).toHaveBeenCalledOnce();
  });

  it('rejects duplicate phone number even when formatted differently', async () => {
    // First call (email lookup) -> null; second call (phone lookup) -> existing user
    prisma.user.findFirst.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'existing_phone' });

    await expect(
      service.sendSignupOtp({
        name: 'Arjun',
        email: 'new@example.com',
        phone: '+91 9876543210',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects registration when OTP is wrong', async () => {
    prisma.user.findFirst.mockResolvedValue(null);
    await service.sendSignupOtp({
      name: 'Arjun',
      email: 'arjun@example.com',
      phone: '9876543210',
    });

    await expect(
      service.registerStudent({
        name: 'Arjun',
        email: 'arjun@example.com',
        phone: '9876543210',
        password: 'Password123',
        otp: '000000',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('succeeds via WhatsApp fallback when email OTP fails', async () => {
    prisma.user.findFirst.mockResolvedValue(null);
    emailService.sendVerificationOtpEmail.mockRejectedValue(new Error('Brevo down'));
    whatsappService.sendSignupOtp.mockResolvedValue({ sent: true });

    const otpRes = await service.sendSignupOtp({
      name: 'Arjun',
      email: 'arjun@example.com',
      phone: '9876543210',
    });

    expect(otpRes.sent).toBe(true);
    expect(otpRes.channels).toEqual({ email: false, whatsapp: true });
  });

  it('sends forgot-password OTP via email & WhatsApp, blocks same previous password, and resets to a new password', async () => {
    const previousHash = await bcrypt.hash('OldPass123', 10);
    prisma.user.findFirst.mockResolvedValue({
      id: 'stu_1',
      name: 'Arjun',
      email: 'arjun@example.com',
      phone: '9876543210',
      passwordHash: previousHash,
    });
    prisma.user.update.mockResolvedValue({ id: 'stu_1' });

    const forgotRes = await service.sendForgotPasswordOtp('arjun@example.com');
    expect(forgotRes.sent).toBe(true);
    expect(forgotRes.channels).toEqual({ email: true, whatsapp: true });

    const resetOtp = emailService.sendPasswordResetOtpEmail.mock.calls[0][0].otp;

    // Entering the same previous password must fail
    await expect(
      service.resetPassword({
        email: 'arjun@example.com',
        otp: resetOtp,
        newPassword: 'OldPass123',
      }),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.user.update).not.toHaveBeenCalled();

    // Entering a new strong password with the same OTP still succeeds
    const resetRes = await service.resetPassword({
      email: 'arjun@example.com',
      otp: resetOtp,
      newPassword: 'NewPassword123',
    });
    expect(resetRes.reset).toBe(true);
    expect(prisma.user.update).toHaveBeenCalledOnce();
  });

  it('rejects weak passwords during registration', async () => {
    await expect(
      service.registerStudent({
        name: 'Arjun',
        email: 'arjun@example.com',
        phone: '9876543210',
        password: 'weak',
        otp: '123456',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('enforces 2FA OTP for admin login via email & WhatsApp', async () => {
    const adminHash = await bcrypt.hash('Aditya@777777', 10);
    prisma.user.findFirst.mockResolvedValue({
      id: 'adm_1',
      name: 'Aditya Tiwari',
      email: 'aditya.tiwari@collegeinfo.app',
      phone: '7015872386',
      role: 'ADMIN',
      passwordHash: adminHash,
    });

    // Direct /auth/login must reject ADMIN
    await expect(
      service.login('aditya.tiwari@collegeinfo.app', 'Aditya@777777'),
    ).rejects.toThrow(UnauthorizedException);

    const step1 = await service.adminSendLoginOtp(
      'aditya.tiwari@collegeinfo.app',
      'Aditya@777777',
    );
    expect(step1.otpRequired).toBe(true);
    expect(step1.channels).toEqual({ email: true, whatsapp: true });

    const otp = emailService.sendAdminOtpEmail.mock.calls[0][0].otp;
    const step2 = await service.adminVerifyLoginOtp('aditya.tiwari@collegeinfo.app', otp);
    expect(step2.accessToken).toBe('signed-jwt-token');
    expect(step2.user.role).toBe('ADMIN');
  });

  it('rejects invalid login credentials with UnauthorizedException', async () => {
    prisma.user.findFirst.mockResolvedValue(null);

    await expect(service.login('missing@example.com', 'secret')).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
