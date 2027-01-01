import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import type { CounselingBoard } from './predictor.service.js';
import { PredictorService } from './predictor.service.js';

const MAX_RANK = 2000000;

export function parsePositiveRank(raw?: string): number {
  if (raw === undefined) return 35000;
  const trimmed = raw.trim();
  if (!/^[1-9]\d*$/.test(trimmed)) {
    throw new BadRequestException(
      `Invalid rank "${raw}". Enter a positive integer between 1 and ${MAX_RANK.toLocaleString('en-US')}.`,
    );
  }
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > MAX_RANK) {
    throw new BadRequestException(
      `Rank must be between 1 and ${MAX_RANK.toLocaleString('en-US')}.`,
    );
  }
  return parsed;
}

@Controller('predictor')
export class PredictorController {
  constructor(private readonly predictorService: PredictorService) {}

  @Get('stats')
  getStats() {
    return this.predictorService.getStats();
  }

  @Get(['josaa', 'cutoffs'])
  predictCutoffs(
    @Query('counseling') counseling?: CounselingBoard,
    @Query('rank') rank?: string,
    @Query('examType') examType?: 'JEE_MAIN' | 'JEE_ADV' | 'ALL',
    @Query('category') category?: string,
    @Query('homeState') homeState?: string,
    @Query('quotaFilter') quotaFilter?: 'AUTO' | 'HS' | 'OS' | 'AI' | 'ALL',
    @Query('gender') gender?: string,
    @Query('round') round?: string,
    @Query('instituteType') instituteType?: string,
    @Query('chanceFilter') chanceFilter?: 'ALL' | 'Safe' | 'Moderate' | 'Ambitious',
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('limit') limit?: string,
  ) {
    const parsedRank = parsePositiveRank(rank);
    const parsedPage = Math.min(500, Math.max(1, Number.parseInt(page ?? '1', 10) || 1));
    const parsedPageSize = pageSize
      ? Math.min(50, Math.max(1, Number.parseInt(pageSize, 10) || 10))
      : undefined;
    const parsedLimit = Math.min(50, Math.max(1, Number.parseInt(limit ?? '12', 10) || 12));

    return this.predictorService.predict({
      counseling: counseling ?? 'JOSAA',
      rank: parsedRank,
      examType,
      category,
      homeState,
      quotaFilter,
      gender,
      round: round ? Number.parseInt(round, 10) : undefined,
      instituteType,
      chanceFilter,
      search: search ? search.slice(0, 80) : undefined,
      page: parsedPage,
      pageSize: parsedPageSize,
      limit: parsedLimit,
    });
  }
}
