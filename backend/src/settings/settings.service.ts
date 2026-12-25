import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

const SECRET_KEYS = new Set(['gemini_api_key']);

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getAllMap() {
    const rows = await this.prisma.siteSetting.findMany();
    const map: Record<string, string> = {};
    let hasDbKey = false;
    for (const r of rows) {
      if (SECRET_KEYS.has(r.key)) {
        if (r.value.trim().length > 0) hasDbKey = true;
        continue;
      }
      map[r.key] = r.value;
    }
    map.gemini_configured =
      Boolean(process.env.GEMINI_API_KEY?.trim()) || hasDbKey ? 'true' : 'false';
    return map;
  }

  async getAdminMap() {
    const map = await this.getAllMap();
    const keyRow = await this.prisma.siteSetting.findUnique({
      where: { key: 'gemini_api_key' },
    });
    const raw = process.env.GEMINI_API_KEY?.trim() || keyRow?.value?.trim() || '';
    if (raw) {
      const masked =
        raw.length > 10 ? `${raw.slice(0, 6)}••••••••${raw.slice(-4)}` : '••••••••';
      map.gemini_api_key = masked;
      map.gemini_configured = 'true';
    } else {
      map.gemini_api_key = '';
    }
    return map;
  }

  async updateMany(updates: Record<string, string>) {
    for (const [key, value] of Object.entries(updates)) {
      if (key === 'gemini_configured') continue;
      const strVal = String(value ?? '').trim();
      if (key === 'gemini_api_key' && strVal.includes('••••')) {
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
