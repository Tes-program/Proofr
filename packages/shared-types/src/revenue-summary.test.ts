import { describe, expect, it } from 'vitest';
import { RevenueSummarySchema } from './revenue-summary';

describe('RevenueSummarySchema', () => {
  const valid = {
    merchantId: '507f1f77bcf86cd799439011',
    periodStart: '2026-01-01T00:00:00.000Z',
    periodEnd: '2026-01-31T23:59:59.000Z',
    grossInflow: 500000,
    verifiedRevenue: 450000,
    flaggedAmount: 50000,
    transactionCount: 20,
    dailyTrend: [{ date: '2026-01-01T00:00:00.000Z', grossInflow: 10000, verifiedRevenue: 10000 }],
    revenueConfidenceScore: 82,
  };

  it('parses a valid revenue summary', () => {
    const result = RevenueSummarySchema.parse(valid);
    expect(result.revenueConfidenceScore).toBe(82);
  });

  it('rejects a confidence score outside 0-100', () => {
    expect(() => RevenueSummarySchema.parse({ ...valid, revenueConfidenceScore: 101 })).toThrow();
    expect(() => RevenueSummarySchema.parse({ ...valid, revenueConfidenceScore: -1 })).toThrow();
  });

  it('rejects a negative transaction count', () => {
    expect(() => RevenueSummarySchema.parse({ ...valid, transactionCount: -1 })).toThrow();
  });
});
