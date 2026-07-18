import type { DailyTrendPoint } from '@proofr/shared-types';

export function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG', { maximumFractionDigits: 0 })}`;
}

const MIN_BAR_HEIGHT = 4;
const MAX_BAR_HEIGHT = 120;

/** Scales a single day's gross inflow into a bar height relative to the trend's peak day. */
export function trendBarHeight(value: number, trend: DailyTrendPoint[]): number {
  const max = Math.max(...trend.map((point) => point.grossInflow), 1);
  return MIN_BAR_HEIGHT + (value / max) * (MAX_BAR_HEIGHT - MIN_BAR_HEIGHT);
}

/**
 * Accepts either a bare share token or a full shareableUrl (anything ending
 * in `/<token>`) pasted by a lender, and returns just the token.
 */
export function extractShareToken(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  const segments = trimmed.split('/').filter(Boolean);
  return segments[segments.length - 1] ?? '';
}

export function totalPages(total: number, limit: number): number {
  return Math.max(1, Math.ceil(total / limit));
}
