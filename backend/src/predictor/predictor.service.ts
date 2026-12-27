import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export interface JosaaPredictionQuery {
  rank: number;
  examType?: 'JEE_MAIN' | 'JEE_ADV' | 'ALL';
  category?: string;
  homeState?: string;
  gender?: string;
  round?: number;
  instituteType?: string;
  search?: string;
  limit?: number;
}

const STATE_INSTITUTE_KEYWORDS: Record<string, string[]> = {
  UP: ['Allahabad', 'Motilal Nehru'],
  Delhi: ['Delhi'],
  MP: ['Bhopal', 'Maulana Azad'],
  Haryana: ['Kurukshetra'],
  Rajasthan: ['Jaipur', 'Malaviya'],
  Maharashtra: ['Nagpur', 'Visvesvaraya'],
  Karnataka: ['Surathkal'],
  'Tamil Nadu': ['Tiruchirappalli'],
  Telangana: ['Warangal'],
  Odisha: ['Rourkela'],
  'West Bengal': ['Durgapur'],
  Punjab: ['Jalandhar'],
  Bihar: ['Patna'],
  Jharkhand: ['Jamshedpur'],
  Gujarat: ['Surat', 'Sardar Vallabhbhai'],
  Assam: ['Silchar'],
  'Andhra Pradesh': ['Tadepalligudem'],
  Uttarakhand: ['Uttarakhand'],
  'Himachal Pradesh': ['Hamirpur'],
  Chhattisgarh: ['Raipur'],
};

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

@Injectable()
export class PredictorService implements OnModuleInit {
  private readonly logger = new Logger(PredictorService.name);
  private seeding = false;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit() {
    // Auto-ingest single-year JoSAA Rounds 1-5 in background if table is empty
    this.ensureSeeded().catch((err) => {
      this.logger.warn(`Background JoSAA seed skipped/deferred: ${err?.message ?? err}`);
    });
  }

  async ensureSeeded() {
    if (this.seeding) return;
    const count = await this.prisma.josaaCutoff.count();
    if (count > 0) return;

    this.seeding = true;
    try {
      // Load Round 5 first so final-round predictions are available within seconds, then Rounds 1-4
      const rounds = [5, 4, 3, 2, 1];
      for (const r of rounds) {
        const url = `https://raw.githubusercontent.com/pardhavmaradani/josaa-sql-interface/main/csv/josaa-2024-r${r}-all.csv`;
        const res = await fetch(url, { signal: AbortSignal.timeout(25000) });
        if (!res.ok) continue;
        const text = await res.text();
        const lines = text.split(/\r?\n/).slice(1);
        const batch: Array<{
          year: number;
          round: number;
          institute: string;
          instituteType: string;
          program: string;
          quota: string;
          seatType: string;
          gender: string;
          openingRank: number;
          closingRank: number;
        }> = [];

        for (const line of lines) {
          if (!line.trim()) continue;
          const cols = parseCsvLine(line);
          if (cols.length < 10) continue;
          const orank = Number.parseInt(cols[8].replace(/\D/g, ''), 10);
          const crank = Number.parseInt(cols[9].replace(/\D/g, ''), 10);
          if (!Number.isFinite(orank) || !Number.isFinite(crank)) continue;
          batch.push({
            year: Number.parseInt(cols[0], 10) || 2024,
            round: Number.parseInt(cols[1], 10) || r,
            instituteType: cols[2] || 'NIT',
            institute: cols[3],
            program: cols[4],
            quota: cols[5] || 'OS',
            seatType: cols[6] || 'OPEN',
            gender: cols[7] || 'Gender-Neutral',
            openingRank: orank,
            closingRank: crank,
          });
        }

        for (let i = 0; i < batch.length; i += 1000) {
          await this.prisma.josaaCutoff.createMany({
            data: batch.slice(i, i + 1000),
          });
        }
        this.logger.log(`Ingested JoSAA 2024 Round ${r}: ${batch.length} rows`);
      }
    } finally {
      this.seeding = false;
    }
  }

  async getStats() {
    const total = await this.prisma.josaaCutoff.count();
    return {
      counseling: 'JoSAA',
      year: 2024,
      totalRows: total,
      rounds: [1, 2, 3, 4, 5],
      seeding: this.seeding,
    };
  }

  async predictJosaa(query: JosaaPredictionQuery) {
    const rank = Math.max(1, Math.round(query.rank || 35000));
    const round = query.round && query.round >= 1 && query.round <= 5 ? query.round : 5;
    const rawCat = (query.category ?? 'OPEN').toUpperCase();
    const seatType = rawCat === 'GENERAL' ? 'OPEN' : rawCat;
    const gender = query.gender === 'Female-only' ? 'Female-only' : 'Gender-Neutral';
    const examType = query.examType ?? 'JEE_MAIN';
    const homeState = query.homeState ?? 'UP';
    const limit = Math.min(80, Math.max(10, query.limit ?? 40));

    const minClosing = Math.max(1, Math.floor(rank * 0.55));
    const maxClosing = Math.ceil(rank * 1.35);

    const where: any = {
      round,
      seatType,
      gender,
      closingRank: { gte: minClosing, lte: maxClosing },
    };

    if (query.instituteType && query.instituteType !== 'ALL') {
      where.instituteType = query.instituteType.toUpperCase();
    } else if (examType === 'JEE_ADV') {
      where.instituteType = 'IIT';
    } else if (examType === 'JEE_MAIN') {
      where.instituteType = { in: ['NIT', 'IIIT', 'GFTI'] };
    }

    if (query.search?.trim()) {
      const q = query.search.trim();
      where.OR = [
        { institute: { contains: q, mode: 'insensitive' } },
        { program: { contains: q, mode: 'insensitive' } },
      ];
    }

    const rows = await this.prisma.josaaCutoff.findMany({
      where,
      orderBy: { closingRank: 'asc' },
      take: 240,
    });

    const hsKeywords = STATE_INSTITUTE_KEYWORDS[homeState] ?? [];
    const filtered = rows.filter((row) => {
      if (row.quota === 'AI') return true;
      const isHomeNit = hsKeywords.some((kw) =>
        row.institute.toLowerCase().includes(kw.toLowerCase()),
      );
      if (row.quota === 'HS') return isHomeNit;
      if (row.quota === 'OS') return !isHomeNit;
      return true;
    });

    const results = filtered.slice(0, limit).map((row) => {
      let chance: 'Safe' | 'Moderate' | 'Ambitious' = 'Ambitious';
      let confidence = 35;

      if (rank <= row.closingRank * 0.85) {
        chance = 'Safe';
        confidence = Math.min(96, Math.max(82, Math.round(95 - (rank / row.closingRank) * 15)));
      } else if (rank <= row.closingRank * 1.05) {
        chance = 'Moderate';
        confidence = Math.min(80, Math.max(54, Math.round(80 - ((rank - row.closingRank * 0.85) / (row.closingRank * 0.2)) * 25)));
      } else {
        chance = 'Ambitious';
        confidence = Math.min(48, Math.max(20, Math.round(48 - ((rank - row.closingRank * 1.05) / (row.closingRank * 0.3)) * 26)));
      }

      return {
        id: row.id,
        institute: row.institute,
        instituteType: row.instituteType,
        program: row.program,
        quota: row.quota,
        seatType: row.seatType,
        gender: row.gender,
        round: row.round,
        year: row.year,
        openingRank: row.openingRank,
        closingRank: row.closingRank,
        chance,
        confidence,
      };
    });

    const safeCount = results.filter((r) => r.chance === 'Safe').length;
    const moderateCount = results.filter((r) => r.chance === 'Moderate').length;
    const ambitiousCount = results.filter((r) => r.chance === 'Ambitious').length;

    return {
      counseling: 'JoSAA',
      year: 2024,
      round,
      rank,
      seatType,
      homeState,
      gender,
      totalMatches: results.length,
      summary: { safeCount, moderateCount, ambitiousCount },
      results,
    };
  }
}
