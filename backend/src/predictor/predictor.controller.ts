import { Controller, Get, Query } from '@nestjs/common';
import { PredictorService } from './predictor.service.js';

@Controller('predictor')
export class PredictorController {
  constructor(private readonly predictorService: PredictorService) {}

  @Get('stats')
  getStats() {
    return this.predictorService.getStats();
  }

  @Get('josaa')
  predictJosaa(
    @Query('rank') rank?: string,
    @Query('examType') examType?: 'JEE_MAIN' | 'JEE_ADV' | 'ALL',
    @Query('category') category?: string,
    @Query('homeState') homeState?: string,
    @Query('gender') gender?: string,
    @Query('round') round?: string,
    @Query('instituteType') instituteType?: string,
    @Query('search') search?: string,
    @Query('limit') limit?: string,
  ) {
    return this.predictorService.predictJosaa({
      rank: Number.parseInt(rank ?? '35000', 10) || 35000,
      examType,
      category,
      homeState,
      gender,
      round: round ? Number.parseInt(round, 10) : 5,
      instituteType,
      search,
      limit: limit ? Number.parseInt(limit, 10) : 40,
    });
  }
}
