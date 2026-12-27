import type { NextFunction, Request, Response } from 'express';

interface RateRule {
  prefix: string;
  method?: string;
  windowMs: number;
  max: number;
}

interface Bucket {
  count: number;
  resetAt: number;
}

const RULES: RateRule[] = [
  { prefix: '/api/auth/login', method: 'POST', windowMs: 15 * 60_000, max: 10 },
  { prefix: '/api/chat', method: 'POST', windowMs: 60_000, max: 20 },
  { prefix: '/api/enrollments', method: 'POST', windowMs: 60_000, max: 15 },
  { prefix: '/api/leads', method: 'POST', windowMs: 60_000, max: 15 },
  { prefix: '/api/predictor', method: 'GET', windowMs: 60_000, max: 60 },
];

const DEFAULT_RULE = { windowMs: 60_000, max: 180 };
const buckets = new Map<string, Bucket>();
let lastCleanup = Date.now();

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

export function rateLimitMiddleware(req: Request, res: Response, next: NextFunction) {
  const now = Date.now();
  if (now - lastCleanup > 5 * 60_000 && buckets.size > 500) {
    for (const [key, b] of buckets.entries()) {
      if (b.resetAt <= now) buckets.delete(key);
    }
    lastCleanup = now;
  }

  const path = req.path || req.originalUrl || '';
  const matched = RULES.find(
    (r) => path.startsWith(r.prefix) && (!r.method || r.method === req.method),
  );
  const windowMs = matched?.windowMs ?? DEFAULT_RULE.windowMs;
  const max = matched?.max ?? DEFAULT_RULE.max;
  const bucketKey = `${matched ? `${matched.method ?? 'ANY'}:${matched.prefix}` : 'GLOBAL'}:${getClientIp(req)}`;

  const existing = buckets.get(bucketKey);
  if (!existing || existing.resetAt <= now) {
    buckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return next();
  }

  if (existing.count >= max) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    return res.status(429).json({
      statusCode: 429,
      message: 'Too many requests. Please wait a moment and try again.',
    });
  }

  existing.count += 1;
  return next();
}
