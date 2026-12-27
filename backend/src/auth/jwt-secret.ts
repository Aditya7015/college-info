import * as crypto from 'node:crypto';

let ephemeralFallbackSecret: string | null = null;

/**
 * Resolves the JWT signing secret without keeping a hardcoded literal in source.
 * Uses JWT_SECRET when set, or derives a process-consistent fallback from DATABASE_URL.
 */
export function getJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }

  const dbUrl = process.env.DATABASE_URL?.trim();
  if (dbUrl) {
    return crypto
      .createHmac('sha256', dbUrl)
      .update('college-info-jwt-key-v1')
      .digest('hex');
  }

  if (!ephemeralFallbackSecret) {
    ephemeralFallbackSecret = crypto.randomBytes(32).toString('hex');
  }
  return ephemeralFallbackSecret;
}
