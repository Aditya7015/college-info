import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

const SECRET_KEYS = new Set([
  'gemini_api_key',
  'razorpay_key_secret',
  'razorpay_webhook_secret',
]);

const ALLOWED_SETTING_KEYS = new Set([
  'upi_vpa',
  'upi_name',
  'support_whatsapp',
  'support_email',
  'youtube_url',
  'instagram_url',
  'facebook_url',
  'linkedin_url',
  'youtube_subscribers',
  'youtube_views',
  'mentored_students',
  'years_experience',
  'gemini_api_key',
  'razorpay_key_id',
  'razorpay_key_secret',
  'razorpay_webhook_secret',
]);

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  private maskSecret(val: string): string {
    if (!val) return '';
    return val.length > 10 ? `${val.slice(0, 6)}••••••••${val.slice(-4)}` : '••••••••';
  }

  async getAllMap() {
    const rows = await this.prisma.siteSetting.findMany();
    const map: Record<string, string> = {};
    let hasDbGemini = false;
    let hasDbRzpSecret = false;

    for (const r of rows) {
      if (SECRET_KEYS.has(r.key)) {
        if (r.key === 'gemini_api_key' && r.value.trim()) hasDbGemini = true;
        if (r.key === 'razorpay_key_secret' && r.value.trim()) hasDbRzpSecret = true;
        continue;
      }
      map[r.key] = r.value;
    }

    const rzpKeyId = process.env.RAZORPAY_KEY_ID?.trim() || map.razorpay_key_id?.trim() || '';
    const hasRzpSecret = Boolean(process.env.RAZORPAY_KEY_SECRET?.trim()) || hasDbRzpSecret;
    map.gemini_configured =
      Boolean(process.env.GEMINI_API_KEY?.trim()) || hasDbGemini ? 'true' : 'false';
    map.razorpay_configured = Boolean(rzpKeyId && hasRzpSecret) ? 'true' : 'false';
    map.razorpay_mode = rzpKeyId.startsWith('rzp_live_')
      ? 'live'
      : rzpKeyId
        ? 'test'
        : 'upi';
    if (rzpKeyId && !map.razorpay_key_id) {
      map.razorpay_key_id = rzpKeyId;
    }
    return map;
  }

  async getAdminMap() {
    const map = await this.getAllMap();
    const rows = await this.prisma.siteSetting.findMany({
      where: { key: { in: Array.from(SECRET_KEYS) } },
    });
    const dbSecrets = Object.fromEntries(rows.map((r) => [r.key, r.value]));

    const geminiRaw =
      process.env.GEMINI_API_KEY?.trim() || dbSecrets.gemini_api_key?.trim() || '';
    map.gemini_api_key = this.maskSecret(geminiRaw);
    map.gemini_configured = geminiRaw ? 'true' : 'false';

    const rzpSecretRaw =
      process.env.RAZORPAY_KEY_SECRET?.trim() || dbSecrets.razorpay_key_secret?.trim() || '';
    map.razorpay_key_secret = this.maskSecret(rzpSecretRaw);

    const rzpWebhookRaw =
      process.env.RAZORPAY_WEBHOOK_SECRET?.trim() ||
      dbSecrets.razorpay_webhook_secret?.trim() ||
      '';
    map.razorpay_webhook_secret = this.maskSecret(rzpWebhookRaw);

    return map;
  }

  async updateMany(updates: Record<string, string>) {
    for (const [key, value] of Object.entries(updates)) {
      if (!ALLOWED_SETTING_KEYS.has(key)) {
        continue;
      }
      const strVal = String(value ?? '').trim().slice(0, 2000);
      if (SECRET_KEYS.has(key) && strVal.includes('••••')) {
        continue;
      }
      await this.prisma.siteSetting.upsert({
        where: { key },
        update: { value: strVal },
        create: { key, value: strVal },
      });
    }
    return this.getAdminMap();
  }
}
