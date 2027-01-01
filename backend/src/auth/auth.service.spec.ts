import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service.js';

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
  };
  let jwtService: { signAsync: ReturnType<typeof vi.fn> };
  let emailService: { sendWelcomeEmail: ReturnType<typeof vi.fn> };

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
    };
    jwtService = {
      signAsync: vi.fn().mockResolvedValue('signed-jwt-token'),
    };
    emailService = {
      sendWelcomeEmail: vi.fn().mockResolvedValue(undefined),
    };
    service = new AuthService(
      prisma as never,
      jwtService as unknown as JwtService,
      emailService as never,
    );
  });

  it('registers a new student, hashes password, and creates a Lead record', async () => {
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

    const res = await service.registerStudent({
      name: 'Arjun Verma',
      email: 'Arjun@Example.com',
      phone: '9876543210',
      password: 'Password123',
      examRank: '25000',
      targetCounseling: 'JOSAA',
      homeState: 'Uttar Pradesh',
    });

    expect(res.accessToken).toBe('signed-jwt-token');
    expect(res.user.email).toBe('arjun@example.com');
    expect(res.user.role).toBe('STUDENT');
    expect(prisma.user.create).toHaveBeenCalledOnce();
    expect(prisma.lead.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: 'Arjun Verma',
          phone: '9876543210',
          email: 'arjun@example.com',
          examRank: '25000',
          targetCounseling: 'JOSAA',
        }),
      }),
    );
    expect(emailService.sendWelcomeEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Arjun Verma',
        email: 'arjun@example.com',
        examRank: '25000',
        targetCounseling: 'JOSAA',
      }),
    );
  });

  it('rejects duplicate email registration with ConflictException', async () => {
    prisma.user.findFirst.mockResolvedValue({ id: 'existing_1' });

    await expect(
      service.registerStudent({
        name: 'Arjun',
        email: 'arjun@example.com',
        phone: '9876543210',
        password: 'Password123',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects invalid login credentials with UnauthorizedException', async () => {
    prisma.user.findFirst.mockResolvedValue(null);

    await expect(service.login('missing@example.com', 'secret')).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
