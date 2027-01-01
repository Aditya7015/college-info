import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { PredictorService } from './predictor.service.js';

describe('PredictorService rank boundary & matching', () => {
  const findManyMock = vi.fn();
  const mockPrisma = {
    josaaCutoff: {
      findMany: findManyMock,
      count: vi.fn().mockResolvedValue(1),
    },
  } as unknown as PrismaService;

  const service = new PredictorService(mockPrisma);

  beforeEach(() => {
    findManyMock.mockReset();
  });

  it('throws BadRequestException for rank <= 0 or non-integers', async () => {
    for (const badRank of [0, -10, 1.5, NaN, 2000001]) {
      await expect(
        service.predict({ counseling: 'JOSAA', rank: badRank }),
      ).rejects.toThrow(BadRequestException);
    }
    expect(findManyMock).not.toHaveBeenCalled();
  });

  it('returns matches for rank=1 even when institute opening/closing ranks are higher (no upper cutoff cap)', async () => {
    findManyMock.mockResolvedValue([
      {
        id: '1',
        counseling: 'JOSAA',
        year: 2024,
        round: 5,
        institute: 'National Institute of Technology, Tiruchirappalli',
        instituteType: 'NIT',
        program: 'Computer Science and Engineering',
        quota: 'OS',
        seatType: 'OPEN',
        gender: 'Gender-Neutral',
        openingRank: 450,
        closingRank: 1200,
      },
    ]);

    const res = await service.predict({
      counseling: 'JOSAA',
      rank: 1,
      category: 'OPEN',
      homeState: 'Uttar Pradesh',
      quotaFilter: 'AUTO',
      round: 5,
    });

    const whereArg = findManyMock.mock.calls[0][0].where;
    expect(whereArg.closingRank).toEqual({ gte: 1 });
    expect(res.totalMatches).toBe(1);
    expect(res.results[0].chance).toBe('Safe');
  });
});
