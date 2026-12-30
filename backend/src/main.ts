import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import compression from 'compression';
import { json, type NextFunction, type Request, type Response } from 'express';
import { AppModule } from './app.module.js';
import { rateLimitMiddleware } from './common/rate-limit.middleware.js';

function isAllowedOrigin(origin: string, extraOrigins: string[]): boolean {
  if (
    origin === 'http://localhost:3000' ||
    origin === 'http://127.0.0.1:3000' ||
    origin === 'https://collegeinfo.dpdns.org' ||
    origin === 'https://www.collegeinfo.dpdns.org' ||
    origin === 'https://collegeinfo.app' ||
    origin === 'https://www.collegeinfo.app' ||
    origin === 'https://college-info-sepia.vercel.app' ||
    extraOrigins.includes(origin)
  ) {
    return true;
  }

  try {
    const parsed = new URL(origin);
    if (
      parsed.protocol === 'https:' &&
      parsed.hostname.endsWith('.vercel.app') &&
      (parsed.hostname.startsWith('college-info') || parsed.hostname.startsWith('collegeinfo'))
    ) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });
  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.disable('x-powered-by');
  expressApp.set('trust proxy', 1);

  app.use(compression());
  app.use(json({ limit: '6mb' }));

  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

    // Edge/browser caching for public read-only catalog & predictor endpoints
    if (
      req.method === 'GET' &&
      (req.path.startsWith('/api/predictor') ||
        req.path === '/api/courses' ||
        req.path === '/api/platforms' ||
        req.path === '/api/settings')
    ) {
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    }

    next();
  });

  app.use(rateLimitMiddleware);
  app.setGlobalPrefix('api');

  const extraOrigins = (process.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      if (!origin) return callback(null, true);
      if (isAllowedOrigin(origin, extraOrigins)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );
  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
  console.log(`College Info NestJS API running on http://localhost:${port}/api`);
}

await bootstrap();
