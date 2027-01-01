import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PredictorController,
  parsePositiveRank,
} from './predictor.controller.js';
import type { PredictorService } from './predictor.service.js';

describe('PredictorController & parsePositiveRank', () => {
  const mockPredict = vi.fn().mockResolvedValue({
    totalMatches: 10,
    results: [],
  });
  const mockService = {
    predict: mockPredict,
    getStats: vi.fn(),
  } as unknown as PredictorService;
  const controller = new PredictorController(mockService);

  beforeEach(() => {
    mockPredict.mockClear();
  });

  it('rejects rank=0 instead of falling back to default 35000', () => {
    expect(() => parsePositiveRank('0')).toThrow(BadRequestException);
    expect(() => controller.predictCutoffs('JOSAA', '0')).toThrow(
      BadRequestException,
    );
    expect(mockPredict).not.toHaveBeenCalled();
  });

  it('rejects negative, decimal, empty, non-numeric, and out-of-range ranks', () => {
    for (const invalid of ['', '   ', '-1', '-35000', '12.5', 'abc', '2000001']) {
      expect(() => parsePositiveRank(invalid)).toThrow(BadRequestException);
    }
  });

  it('accepts boundary ranks 1 and 2000000 and defaults only when rank is omitted', async () => {
    await controller.predictCutoffs('JOSAA', '1');
    expect(mockPredict).toHaveBeenCalledWith(
      expect.objectContaining({ rank: 1 }),
    );

    await controller.predictCutoffs('JOSAA', '2000000');
    expect(mockPredict).toHaveBeenCalledWith(
      expect.objectContaining({ rank: 2000000 }),
    );

    await controller.predictCutoffs('JOSAA', undefined);
    expect(mockPredict).toHaveBeenCalledWith(
      expect.objectContaining({ rank: 35000 }),
    );
  });
});
