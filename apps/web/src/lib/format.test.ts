import { describe, expect, it } from 'vitest';
import { extractShareToken, formatNaira, totalPages, trendBarHeight } from './format';

describe('formatNaira', () => {
  it('formats with a naira sign and thousands separators', () => {
    expect(formatNaira(55000)).toBe('₦55,000');
  });

  it('formats zero', () => {
    expect(formatNaira(0)).toBe('₦0');
  });
});

describe('trendBarHeight', () => {
  const trend = [
    { date: new Date('2026-01-01'), grossInflow: 10000, verifiedRevenue: 10000 },
    { date: new Date('2026-01-02'), grossInflow: 20000, verifiedRevenue: 20000 },
  ];

  it('gives the peak day the maximum height', () => {
    expect(trendBarHeight(20000, trend)).toBe(120);
  });

  it('gives a zero-value day the minimum height', () => {
    expect(trendBarHeight(0, trend)).toBe(4);
  });

  it('does not divide by zero for an all-zero trend', () => {
    const zeroTrend = [{ date: new Date('2026-01-01'), grossInflow: 0, verifiedRevenue: 0 }];
    expect(Number.isFinite(trendBarHeight(0, zeroTrend))).toBe(true);
  });
});

describe('extractShareToken', () => {
  it('returns a bare token unchanged', () => {
    expect(extractShareToken('abc123')).toBe('abc123');
  });

  it('extracts the token from a full shareable URL', () => {
    expect(extractShareToken('https://proofr.app/lender/abc123')).toBe('abc123');
  });

  it('trims whitespace and trailing slashes', () => {
    expect(extractShareToken('  https://proofr.app/lender/abc123/  ')).toBe('abc123');
  });

  it('returns an empty string for empty input', () => {
    expect(extractShareToken('   ')).toBe('');
  });
});

describe('totalPages', () => {
  it('computes the ceiling of total/limit', () => {
    expect(totalPages(45, 20)).toBe(3);
  });

  it('is never less than 1, even for zero total', () => {
    expect(totalPages(0, 20)).toBe(1);
  });
});
