import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import * as crypto from 'node:crypto';
import { Redis } from 'ioredis';
import { getJwtSecret } from './jwt-secret.js';

interface OtpRecord {
  otpHash: string;
  phone: string;
  name: string;
  attempts: number;
  expiresAt: number;
  cooldownUntil: number;
}

const OTP_TTL_SECONDS = 600; // 10 minutes
const OTP_COOLDOWN_SECONDS = 45;
const MAX_OTP_ATTEMPTS = 5;

@Injectable()
export class OtpStoreService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OtpStoreService.name);
  private redis: Redis | null = null;
  private readonly memoryStore = new Map<string, OtpRecord>();

  async onModuleInit() {
    const redisUrl = process.env.REDIS_URL?.trim();
    if (!redisUrl) return;
    try {
      this.redis = new Redis(redisUrl, {
        maxRetriesPerRequest: 2,
        enableReadyCheck: true,
        lazyConnect: true,
        ...(redisUrl.startsWith('rediss://') ? { tls: { rejectUnauthorized: false } } : {}),
      });
      await this.redis.connect();
    } catch (err: any) {
      this.logger.warn(`Redis unavailable for OTP store, using memory fallback: ${err?.message}`);
      this.redis = null;
    }
  }

  async onModuleDestroy() {
    if (this.redis) {
      await this.redis.quit().catch(() => {});
      this.redis = null;
    }
  }

  private hashOtp(email: string, otp: string): string {
    return crypto
      .createHmac('sha256', getJwtSecret())
      .update(`${email.toLowerCase()}:${otp}`)
      .digest('hex');
  }

  private key(email: string, purpose: 'signup' | 'reset' | 'admin_login' = 'signup'): string {
    return `auth:otp:${purpose}:${email.toLowerCase()}`;
  }

  private async getRecord(
    email: string,
    purpose: 'signup' | 'reset' | 'admin_login' = 'signup',
  ): Promise<OtpRecord | null> {
    const k = this.key(email, purpose);
    if (this.redis) {
      const raw = await this.redis.get(k);
      return raw ? (JSON.parse(raw) as OtpRecord) : null;
    }
    const rec = this.memoryStore.get(k) ?? null;
    if (rec && rec.expiresAt <= Date.now()) {
      this.memoryStore.delete(k);
      return null;
    }
    return rec;
  }

  private async saveRecord(
    email: string,
    rec: OtpRecord,
    purpose: 'signup' | 'reset' | 'admin_login' = 'signup',
  ): Promise<void> {
    const k = this.key(email, purpose);
    if (this.redis) {
      const ttl = Math.max(1, Math.ceil((rec.expiresAt - Date.now()) / 1000));
      await this.redis.set(k, JSON.stringify(rec), 'EX', ttl);
      return;
    }
    this.memoryStore.set(k, rec);
  }

  async deleteRecord(email: string, purpose: 'signup' | 'reset' | 'admin_login' = 'signup'): Promise<void> {
    const k = this.key(email, purpose);
    if (this.redis) {
      await this.redis.del(k);
    }
    this.memoryStore.delete(k);
  }

  async issueOtp(
    email: string,
    phone: string,
    name: string,
    purpose: 'signup' | 'reset' | 'admin_login' = 'signup',
  ): Promise<{ otp: string; cooldownSeconds: number; expiresInSeconds: number }> {
    const existing = await this.getRecord(email, purpose);
    const now = Date.now();
    if (existing && existing.cooldownUntil > now) {
      const waitSec = Math.ceil((existing.cooldownUntil - now) / 1000);
      throw new HttpException(
        `Please wait ${waitSec}s before requesting another verification code.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const rec: OtpRecord = {
      otpHash: this.hashOtp(email, otp),
      phone,
      name,
      attempts: 0,
      expiresAt: now + OTP_TTL_SECONDS * 1000,
      cooldownUntil: now + OTP_COOLDOWN_SECONDS * 1000,
    };

    await this.saveRecord(email, rec, purpose);
    return {
      otp,
      cooldownSeconds: OTP_COOLDOWN_SECONDS,
      expiresInSeconds: OTP_TTL_SECONDS,
    };
  }

  async verifyOtp(
    email: string,
    phone: string,
    otp: string,
    purpose: 'signup' | 'reset' | 'admin_login' = 'signup',
    consume = true,
  ): Promise<void> {
    const cleanOtp = otp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      throw new BadRequestException('Please enter a valid 6-digit verification code.');
    }

    const rec = await this.getRecord(email, purpose);
    if (!rec || rec.expiresAt <= Date.now()) {
      throw new BadRequestException('Verification code expired. Please request a new code.');
    }

    if (purpose === 'signup' && rec.phone !== phone) {
      throw new BadRequestException(
        'Mobile number changed after OTP was sent. Please request a new verification code.',
      );
    }

    if (rec.attempts >= MAX_OTP_ATTEMPTS) {
      await this.deleteRecord(email, purpose);
      throw new BadRequestException(
        'Too many invalid verification attempts. Please request a new code.',
      );
    }

    const expected = Buffer.from(rec.otpHash, 'hex');
    const actual = Buffer.from(this.hashOtp(email, cleanOtp), 'hex');
    const matched = expected.length === actual.length && crypto.timingSafeEqual(expected, actual);

    if (!matched) {
      rec.attempts += 1;
      await this.saveRecord(email, rec, purpose);
      const left = MAX_OTP_ATTEMPTS - rec.attempts;
      throw new BadRequestException(
        left > 0
          ? `Incorrect verification code. ${left} attempt${left === 1 ? '' : 's'} remaining.`
          : 'Too many invalid verification attempts. Please request a new code.',
      );
    }

    if (consume) {
      await this.deleteRecord(email, purpose);
    }
  }
}
