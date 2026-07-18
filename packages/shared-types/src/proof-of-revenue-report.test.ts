import { describe, expect, it } from 'vitest';
import { ProofOfRevenueReportSchema } from './proof-of-revenue-report';

describe('ProofOfRevenueReportSchema', () => {
  const valid = {
    id: '507f1f77bcf86cd799439011',
    merchantId: '507f1f77bcf86cd799439012',
    generatedAt: '2026-01-01T00:00:00.000Z',
    merchant: { businessName: 'Amaka Foods', kycStatus: 'SUBMITTED' },
    revenueSummary: {
      merchantId: '507f1f77bcf86cd799439012',
      periodStart: '2026-01-01T00:00:00.000Z',
      periodEnd: '2026-01-31T23:59:59.000Z',
      grossInflow: 500000,
      verifiedRevenue: 450000,
      flaggedAmount: 50000,
      transactionCount: 20,
      dailyTrend: [],
      revenueConfidenceScore: 82,
    },
    fraudFlagCount: 1,
    shareableUrl: 'https://proofr.app/lender/abc123',
  };

  it('parses a valid report', () => {
    expect(ProofOfRevenueReportSchema.parse(valid).fraudFlagCount).toBe(1);
  });

  it('never carries bvn, nin, email, or passwordHash on the merchant snapshot', () => {
    const result = ProofOfRevenueReportSchema.parse(valid);
    expect(result.merchant).not.toHaveProperty('bvn');
    expect(result.merchant).not.toHaveProperty('nin');
    expect(result.merchant).not.toHaveProperty('email');
    expect(result.merchant).not.toHaveProperty('passwordHash');
    expect(Object.keys(result.merchant).sort()).toEqual(['businessName', 'kycStatus']);
  });

  it('rejects a non-url shareableUrl', () => {
    expect(() =>
      ProofOfRevenueReportSchema.parse({ ...valid, shareableUrl: 'not-a-url' }),
    ).toThrow();
  });
});
