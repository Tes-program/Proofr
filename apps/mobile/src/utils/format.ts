import type { DailyTrendPoint } from '@proofr/shared-types';

export function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG', { maximumFractionDigits: 0 })}`;
}

const MIN_BAR_HEIGHT = 4;
const MAX_BAR_HEIGHT = 80;

/** Scales a single day's gross inflow into a bar height relative to the trend's peak day. */
export function trendBarHeight(value: number, trend: DailyTrendPoint[]): number {
  const max = Math.max(...trend.map((point) => point.grossInflow), 1);
  return MIN_BAR_HEIGHT + (value / max) * (MAX_BAR_HEIGHT - MIN_BAR_HEIGHT);
}
