/**
 * Validation constants and helpers synchronized verbatim with firebase-blueprint.json
 * and firestore.rules.
 */
export const VALIDATION_LIMITS = {
  maxMoney: 999999999999,
  displayNameMin: 1,
  displayNameMax: 100,
  walletNameMin: 1,
  walletNameMax: 60,
  categoryNameMin: 1,
  categoryNameMax: 50,
  transactionTitleMin: 1,
  transactionTitleMax: 120,
  transactionNoteMax: 300,
  emailMin: 3,
  emailMax: 254,
  idMax: 128,
} as const;

export const VALIDATION_PATTERNS = {
  id: /^[a-zA-Z0-9_-]+$/,
  hexColor: /^#[0-9a-fA-F]{6}$/,
  dateString: /^\d{4}-\d{2}-\d{2}$/,
  monthKey: /^\d{4}-\d{2}$/,
  icon: /^[a-z0-9-]+$/,
  email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
} as const;

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLength);
}

export function isValidPositiveMoney(value: number): boolean {
  return Number.isFinite(value) && value > 0 && value <= VALIDATION_LIMITS.maxMoney;
}

export function isValidNonNegativeMoney(value: number): boolean {
  return Number.isFinite(value) && value >= 0 && value <= VALIDATION_LIMITS.maxMoney;
}

export function isValidDateKey(dateStr: string): boolean {
  return VALIDATION_PATTERNS.dateString.test(dateStr);
}

export function isValidMonthKey(monthKey: string): boolean {
  return VALIDATION_PATTERNS.monthKey.test(monthKey);
}

export function isValidHexColor(color: string): boolean {
  return VALIDATION_PATTERNS.hexColor.test(color);
}
