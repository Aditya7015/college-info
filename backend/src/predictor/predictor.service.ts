import { BadRequestException, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { PrismaService } from '../prisma/prisma.service.js';

export type CounselingBoard =
  | 'JOSAA'
  | 'CSAB'
  | 'AKTU'
  | 'MPDTE'
  | 'JAC_DELHI'
  | 'JAC_CHD'
  | 'IPU'
  | 'WBJEE'
  | 'REAP'
  | 'ALL';

export interface PredictorQuery {
  counseling?: CounselingBoard;
  rank: number;
  examType?: 'JEE_MAIN' | 'JEE_ADV' | 'ALL';
  category?: string;
  homeState?: string;
  quotaFilter?: 'AUTO' | 'HS' | 'OS' | 'AI' | 'ALL';
  gender?: string;
  round?: number;
  instituteType?: string;
  chanceFilter?: 'ALL' | 'Safe' | 'Moderate' | 'Ambitious';
  search?: string;
  page?: number;
  pageSize?: number;
  limit?: number;
}

const STATE_INSTITUTE_KEYWORDS: Record<string, string[]> = {
  'Andhra Pradesh': ['Tadepalligudem', 'Andhra Pradesh'],
  'Arunachal Pradesh': ['Arunachal'],
  Assam: ['Silchar'],
  Bihar: ['Patna'],
  Chandigarh: ['Chandigarh', 'Punjab Engineering College'],
  Chhattisgarh: ['Raipur'],
  Delhi: ['Delhi'],
  Goa: ['Goa'],
  Gujarat: ['Surat', 'Sardar Vallabhbhai'],
  Haryana: ['Kurukshetra'],
  'Himachal Pradesh': ['Hamirpur'],
  'Jammu & Kashmir': ['Srinagar'],
  Jharkhand: ['Jamshedpur'],
  Karnataka: ['Surathkal'],
  Kerala: ['Calicut'],
  Ladakh: ['Srinagar'],
  'Madhya Pradesh': ['Bhopal', 'Maulana Azad'],
  MP: ['Bhopal', 'Maulana Azad'],
  Maharashtra: ['Nagpur', 'Visvesvaraya'],
  Manipur: ['Manipur'],
  Meghalaya: ['Meghalaya'],
  Mizoram: ['Mizoram'],
  Nagaland: ['Nagaland'],
  Odisha: ['Rourkela'],
  Puducherry: ['Puducherry'],
  Punjab: ['Jalandhar'],
  Rajasthan: ['Jaipur', 'Malaviya'],
  Sikkim: ['Sikkim'],
  'Tamil Nadu': ['Tiruchirappalli'],
  Telangana: ['Warangal'],
  Tripura: ['Agartala'],
  'Uttar Pradesh': ['Allahabad', 'Motilal Nehru'],
  UP: ['Allahabad', 'Motilal Nehru'],
  Uttarakhand: ['Uttarakhand'],
  'West Bengal': ['Durgapur'],
  'Andaman & Nicobar': ['Puducherry'],
  'Dadra & Nagar Haveli': ['Surat'],
  Lakshadweep: ['Calicut'],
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

function inferCsabInstituteType(institute: string): string {
  const low = institute.toLowerCase();
  if (low.includes('indian institute of information technology') || low.includes('iiit')) {
    return 'IIIT';
  }
  if (low.includes('national institute of technology') || low.includes('nit ')) {
    return 'NIT';
  }
  return 'GFTI';
}

function resolveDataFile(filename: string): string | null {
  const candidates = [
    path.resolve(process.cwd(), 'prisma/data', filename),
    path.resolve(process.cwd(), 'backend/prisma/data', filename),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

@Injectable()
export class PredictorService implements OnModuleInit {
  private readonly logger = new Logger(PredictorService.name);
  private seeding = false;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit() {
    this.ensureSeeded().catch((err) => {
      this.logger.warn(`Background cutoff seed deferred: ${err?.message ?? err}`);
    });
  }

  async ensureSeeded() {
    if (this.seeding) return;
    this.seeding = true;
    try {
      const [
        josaaCount,
        csabCount,
        aktuGnCount,
        mpdteCount,
        jacDelhiCount,
        jacChdCount,
        ipuCount,
        wbjeeCount,
        reapCount,
      ] = await Promise.all([
        this.prisma.josaaCutoff.count({ where: { counseling: 'JOSAA' } }),
        this.prisma.josaaCutoff.count({ where: { counseling: 'CSAB' } }),
        this.prisma.josaaCutoff.count({
          where: { counseling: 'AKTU', gender: 'Gender-Neutral' },
        }),
        this.prisma.josaaCutoff.count({ where: { counseling: 'MPDTE' } }),
        this.prisma.josaaCutoff.count({ where: { counseling: 'JAC_DELHI' } }),
        this.prisma.josaaCutoff.count({ where: { counseling: 'JAC_CHD' } }),
        this.prisma.josaaCutoff.count({ where: { counseling: 'IPU' } }),
        this.prisma.josaaCutoff.count({ where: { counseling: 'WBJEE' } }),
        this.prisma.josaaCutoff.count({ where: { counseling: 'REAP' } }),
      ]);

      if (josaaCount === 0) await this.seedJosaa();
      if (csabCount === 0) await this.seedCsab();
      if (aktuGnCount === 0) {
        await this.prisma.josaaCutoff.deleteMany({ where: { counseling: 'AKTU' } });
        await this.seedLocalCsv('AKTU', 'UPTAC', 'Uttar Pradesh', 'aktu-cutoffs.csv', 2024);
      }
      if (mpdteCount === 0) {
        await this.seedLocalCsv('MPDTE', 'MPDTE', 'Madhya Pradesh', 'mpdte-cutoffs.csv', 2025);
      }
      if (jacDelhiCount === 0) {
        await this.seedLocalCsv('JAC_DELHI', 'JAC-D', 'Delhi', 'jac-delhi-cutoffs.csv', 2026);
      }
      if (jacChdCount === 0) {
        await this.seedLocalCsv('JAC_CHD', 'JAC-C', 'Chandigarh', 'jac-chandigarh-cutoffs.csv', 2024);
      }
      if (ipuCount === 0) {
        await this.seedLocalCsv('IPU', 'IPU', 'Delhi', 'ipu-cutoffs.csv', 2024);
      }
      if (wbjeeCount === 0) {
        await this.seedLocalCsv('WBJEE', 'WBJEE', 'West Bengal', 'wbjee-cutoffs.csv', 2025);
      }
      if (reapCount === 0) {
        await this.seedLocalCsv('REAP', 'REAP', 'Rajasthan', 'reap-cutoffs.csv', 2024);
      }
    } finally {
      this.seeding = false;
    }
  }

  private async seedJosaa() {
    const rounds = [5, 4, 3, 2, 1];
    for (const r of rounds) {
      const url = `https://raw.githubusercontent.com/pardhavmaradani/josaa-sql-interface/main/csv/josaa-2024-r${r}-all.csv`;
      const res = await fetch(url, { signal: AbortSignal.timeout(25000) });
      if (!res.ok) continue;
      const text = await res.text();
      const lines = text.split(/\r?\n/).slice(1);
      const batch: Array<{
        counseling: string;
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
          counseling: 'JOSAA',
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
        await this.prisma.josaaCutoff.createMany({ data: batch.slice(i, i + 1000) });
      }
      this.logger.log(`Ingested JoSAA 2024 Round ${r}: ${batch.length} rows`);
    }
  }

  private async seedCsab() {
    const url =
      'https://raw.githubusercontent.com/Harith-Y/JoSAA-CSAB-Closing-Rank-Predictor/main/data/csab_ranks_clean.csv';
    const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!res.ok) return;
    const text = await res.text();
    const lines = text.split(/\r?\n/).slice(1);
    const batch: Array<{
      counseling: string;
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
      if (cols.length < 9) continue;
      const year = Number.parseInt(cols[0], 10);
      if (year !== 2024) continue;
      const round = Number.parseInt(cols[1], 10) || 1;
      const orank = Number.parseInt(cols[7].replace(/\D/g, ''), 10);
      const crank = Number.parseInt(cols[8].replace(/\D/g, ''), 10);
      if (!Number.isFinite(orank) || !Number.isFinite(crank) || crank <= 0) continue;

      const rawGender = cols[6] || '';
      const gender = rawGender.toLowerCase().includes('female')
        ? 'Female-only'
        : 'Gender-Neutral';

      batch.push({
        counseling: 'CSAB',
        year: 2024,
        round,
        institute: cols[2],
        instituteType: inferCsabInstituteType(cols[2]),
        program: cols[3],
        quota: cols[4] || 'AI',
        seatType: cols[5] || 'OPEN',
        gender,
        openingRank: orank,
        closingRank: crank,
      });
    }

    for (let i = 0; i < batch.length; i += 1000) {
      await this.prisma.josaaCutoff.createMany({ data: batch.slice(i, i + 1000) });
    }
    this.logger.log(`Ingested CSAB 2024 Special Rounds: ${batch.length} rows`);
  }

  private async seedLocalCsv(
    counseling: string,
    instituteType: string,
    homeState: string,
    filename: string,
    year: number,
  ) {
    const csvPath = resolveDataFile(filename);
    if (!csvPath) {
      this.logger.warn(`${filename} not found on disk; skipping ${counseling} seed.`);
      return;
    }
    const text = fs.readFileSync(csvPath, 'utf8');
    const lines = text.split(/\r?\n/).slice(1);
    const batch: Array<{
      counseling: string;
      year: number;
      round: number;
      institute: string;
      instituteType: string;
      homeState: string;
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
      if (cols.length < 8) continue;
      const round = Number.parseInt(cols[0], 10) || 1;
      const orank = Number.parseInt(cols[6].replace(/\D/g, ''), 10);
      const crank = Number.parseInt(cols[7].replace(/\D/g, ''), 10);
      if (!Number.isFinite(orank) || !Number.isFinite(crank) || crank <= 0) continue;

      batch.push({
        counseling,
        year,
        round,
        institute: cols[1],
        instituteType,
        homeState,
        program: cols[2],
        quota: cols[3] || 'HS',
        seatType: cols[4] || 'OPEN',
        gender: cols[5] || 'Gender-Neutral',
        openingRank: orank,
        closingRank: crank,
      });
    }

    for (let i = 0; i < batch.length; i += 1000) {
      await this.prisma.josaaCutoff.createMany({ data: batch.slice(i, i + 1000) });
    }
    this.logger.log(`Ingested ${counseling}: ${batch.length} rows`);
  }

  async getStats() {
    const [josaa, csab, aktu, mpdte, jac_delhi, jac_chd, ipu, wbjee, reap] = await Promise.all([
      this.prisma.josaaCutoff.count({ where: { counseling: 'JOSAA' } }),
      this.prisma.josaaCutoff.count({ where: { counseling: 'CSAB' } }),
      this.prisma.josaaCutoff.count({ where: { counseling: 'AKTU' } }),
      this.prisma.josaaCutoff.count({ where: { counseling: 'MPDTE' } }),
      this.prisma.josaaCutoff.count({ where: { counseling: 'JAC_DELHI' } }),
      this.prisma.josaaCutoff.count({ where: { counseling: 'JAC_CHD' } }),
      this.prisma.josaaCutoff.count({ where: { counseling: 'IPU' } }),
      this.prisma.josaaCutoff.count({ where: { counseling: 'WBJEE' } }),
      this.prisma.josaaCutoff.count({ where: { counseling: 'REAP' } }),
    ]);
    return {
      totalRows: josaa + csab + aktu + mpdte + jac_delhi + jac_chd + ipu + wbjee + reap,
      boards: { josaa, csab, aktu, mpdte, jac_delhi, jac_chd, ipu, wbjee, reap },
      seeding: this.seeding,
    };
  }

  private getDefaultRound(counseling: CounselingBoard): number {
    switch (counseling) {
      case 'CSAB':
        return 2;
      case 'AKTU':
        return 1;
      case 'MPDTE':
        return 3;
      case 'JAC_DELHI':
        return 1;
      case 'JAC_CHD':
        return 3;
      case 'IPU':
        return 2;
      case 'WBJEE':
        return 2;
      case 'REAP':
        return 3;
      default:
        return 5;
    }
  }

  async predict(query: PredictorQuery) {
    const counseling = (query.counseling ?? 'JOSAA').toUpperCase() as CounselingBoard;
    if (
      !Number.isFinite(query.rank) ||
      !Number.isInteger(query.rank) ||
      query.rank < 1 ||
      query.rank > 2000000
    ) {
      throw new BadRequestException(
        'rank must be a positive integer between 1 and 2000000.',
      );
    }
    const rank = query.rank;
    const rawCat = (query.category ?? 'OPEN').toUpperCase();
    const seatType = rawCat === 'GENERAL' ? 'OPEN' : rawCat;
    const gender = query.gender === 'Female-only' ? 'Female-only' : 'Gender-Neutral';
    const examType = query.examType ?? 'JEE_MAIN';
    const homeState = query.homeState ?? 'Uttar Pradesh';
    const quotaFilter = (query.quotaFilter ?? 'AUTO').toUpperCase();
    const chanceFilter = query.chanceFilter ?? 'ALL';
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(50, Math.max(5, query.pageSize ?? query.limit ?? 12));

    const round =
      query.round && query.round >= 1 && query.round <= 5
        ? query.round
        : this.getDefaultRound(counseling);

    const minClosing = Math.max(1, Math.floor(rank * 0.5));

    const where: any = {
      seatType,
      gender,
      closingRank: { gte: minClosing },
    };

    if (counseling !== 'ALL') {
      where.counseling = counseling;
      where.round = round;
    }

    if (quotaFilter === 'HS' || quotaFilter === 'OS' || quotaFilter === 'AI') {
      where.quota = quotaFilter;
    }

    if (query.instituteType && query.instituteType !== 'ALL') {
      where.instituteType = query.instituteType.toUpperCase();
    } else if (counseling === 'JOSAA') {
      where.instituteType = examType === 'JEE_ADV' ? 'IIT' : { in: ['NIT', 'IIIT', 'GFTI'] };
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
      take: 800,
    });

    const isUp = homeState === 'Uttar Pradesh' || homeState === 'UP';
    const isMp = homeState === 'Madhya Pradesh' || homeState === 'MP';
    const isDelhi = homeState === 'Delhi';
    const isChd = homeState === 'Chandigarh';
    const isWb = homeState === 'West Bengal' || homeState === 'WB';
    const isRaj = homeState === 'Rajasthan';
    const hsKeywords = STATE_INSTITUTE_KEYWORDS[homeState] ?? [];

    const quotaMatched = rows.filter((row) => {
      if (quotaFilter !== 'AUTO') return true;
      if (row.counseling === 'AKTU') {
        return isUp ? row.quota === 'HS' || row.quota === 'AI' : row.quota === 'AI';
      }
      if (row.counseling === 'MPDTE') {
        return isMp ? row.quota === 'HS' || row.quota === 'AI' : row.quota === 'AI';
      }
      if (row.counseling === 'WBJEE') {
        return isWb ? row.quota === 'HS' || row.quota === 'AI' : row.quota === 'AI';
      }
      if (row.counseling === 'REAP') {
        return isRaj ? row.quota === 'HS' || row.quota === 'AI' : row.quota === 'OS' || row.quota === 'AI';
      }
      if (row.counseling === 'JAC_DELHI' || row.counseling === 'IPU') {
        return isDelhi ? row.quota === 'HS' || row.quota === 'AI' : row.quota === 'OS' || row.quota === 'AI';
      }
      if (row.counseling === 'JAC_CHD') {
        return isChd ? row.quota === 'HS' || row.quota === 'AI' : row.quota === 'OS' || row.quota === 'AI';
      }
      if (row.quota === 'AI') return true;
      const isHomeNit = hsKeywords.some((kw) =>
        row.institute.toLowerCase().includes(kw.toLowerCase()),
      );
      if (row.quota === 'HS') return isHomeNit;
      if (row.quota === 'OS') return !isHomeNit;
      return true;
    });

    const classified = quotaMatched.map((row) => {
      let chance: 'Safe' | 'Moderate' | 'Ambitious' = 'Ambitious';
      let confidence = 35;

      if (rank <= row.closingRank * 0.85) {
        chance = 'Safe';
        confidence = Math.min(96, Math.max(82, Math.round(95 - (rank / row.closingRank) * 15)));
      } else if (rank <= row.closingRank * 1.05) {
        chance = 'Moderate';
        confidence = Math.min(
          80,
          Math.max(
            54,
            Math.round(80 - ((rank - row.closingRank * 0.85) / (row.closingRank * 0.2)) * 25),
          ),
        );
      } else {
        chance = 'Ambitious';
        confidence = Math.min(
          48,
          Math.max(
            20,
            Math.round(48 - ((rank - row.closingRank * 1.05) / (row.closingRank * 0.4)) * 26),
          ),
        );
      }

      return {
        id: row.id,
        counseling: row.counseling,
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

    const safeCount = classified.filter((r) => r.chance === 'Safe').length;
    const moderateCount = classified.filter((r) => r.chance === 'Moderate').length;
    const ambitiousCount = classified.filter((r) => r.chance === 'Ambitious').length;

    const finalFiltered =
      chanceFilter === 'ALL'
        ? classified
        : classified.filter((r) => r.chance === chanceFilter);

    const totalMatches = finalFiltered.length;
    const totalPages = Math.max(1, Math.ceil(totalMatches / pageSize));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * pageSize;
    const results = finalFiltered.slice(start, start + pageSize);

    return {
      counseling,
      round,
      rank,
      seatType,
      homeState,
      quotaFilter,
      gender,
      page: safePage,
      pageSize,
      totalMatches,
      totalPages,
      summary: { safeCount, moderateCount, ambitiousCount },
      results,
    };
  }
}
