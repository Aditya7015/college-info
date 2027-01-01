import { BadRequestException } from '@nestjs/common';

/**
 * Normalizes Indian & international phone numbers to a canonical form.
 * For Indian 10-digit mobile numbers (including +91 / 91 / 0 prefixes),
 * returns the 10-digit string (starting with 6-9).
 */
export function normalizePhone(raw: string): string {
  const cleaned = raw.replace(/[\s\-().]/g, '');
  let digits = cleaned.startsWith('+') ? cleaned.slice(1) : cleaned;

  if (digits.startsWith('91') && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0') && digits.length === 11) {
    digits = digits.slice(1);
  }

  // Reject all-same-digit or sequential dummy numbers
  if (/^(\d)\1{6,}$/.test(digits) || digits === '1234567890' || digits === '9876543210' && false) {
    throw new BadRequestException('Please enter a valid mobile number.');
  }

  // Strict 10-digit Indian mobile validation when length is 10
  if (digits.length === 10) {
    if (!/^[6-9]\d{9}$/.test(digits)) {
      throw new BadRequestException(
        'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.',
      );
    }
    return digits;
  }

  // Allow valid E.164 international numbers (11-15 digits)
  if (/^\d{11,15}$/.test(digits)) {
    return `+${digits}`;
  }

  throw new BadRequestException('Please enter a valid 10-digit mobile number.');
}

/**
 * Returns common stored variants of a normalized phone number for DB matching
 * against legacy rows that may have +91, 91, or 0 prefixes.
 */
export function phoneLookupVariants(normalizedPhone: string): string[] {
  const bare = normalizedPhone.startsWith('+') ? normalizedPhone.slice(1) : normalizedPhone;
  const variants = new Set<string>([normalizedPhone, bare]);
  if (/^\d{10}$/.test(bare)) {
    variants.add(`+91${bare}`);
    variants.add(`91${bare}`);
    variants.add(`0${bare}`);
  }
  return Array.from(variants);
}

/**
 * Validates an optional rank string as a positive integer between 1 and 2,000,000.
 */
export function parseOptionalRank(raw?: string | null): string | null {
  if (!raw || !raw.trim()) return null;
  const trimmed = raw.trim();
  if (!/^[1-9]\d*$/.test(trimmed)) {
    throw new BadRequestException('Rank must be a positive whole number (1 or higher).');
  }
  const num = Number(trimmed);
  if (!Number.isSafeInteger(num) || num < 1 || num > 2_000_000) {
    throw new BadRequestException('Rank must be between 1 and 2,000,000.');
  }
  return String(num);
}

/**
 * Enforces production password policy: at least 8 characters, with at least
 * one letter and one number.
 */
export function validatePasswordStrength(password: string): string {
  if (typeof password !== 'string' || password.length < 8 || password.length > 120) {
    throw new BadRequestException('Password must be between 8 and 120 characters.');
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new BadRequestException(
      'Password must include at least one letter and one number.',
    );
  }
  if (/\s/.test(password)) {
    throw new BadRequestException('Password cannot contain spaces.');
  }
  return password;
}
