import { Test } from '@nestjs/testing';
import type { Transaction } from '@proofr/shared-types';
import { TransactionsService } from '../transactions/transactions.service';
import { RevenueService } from './revenue.service';

function tx(overrides: Partial<Transaction>): Transaction {
  return {
    id: 'tx-id',
    merchantId: 'merchant-1',
    monnifyTransactionReference: 'ref',
    accountReference: 'acc-ref',
    amount: 0,
    paymentSourceAccountNumber: null,
    paymentSourceAccountName: null,
    paymentSourceBankName: null,
    paidOn: new Date('2026-01-01T00:00:00.000Z'),
    verified: true,
    fraudFlags: [],
    rawPayload: {},
    ...overrides,
  };
}

describe('RevenueService', () => {
  let service: RevenueService;
  let transactionsService: { findAllForMerchantInRange: jest.Mock };

  beforeEach(async () => {
    transactionsService = { findAllForMerchantInRange: jest.fn() };
    const moduleRef = await Test.createTestingModule({
      providers: [
        RevenueService,
        { provide: TransactionsService, useValue: transactionsService },
      ],
    }).compile();
    service = moduleRef.get(RevenueService);
  });

  it('produces the exact expected summary for a mixed fixture set (some flagged, across multiple days)', async () => {
    transactionsService.findAllForMerchantInRange.mockResolvedValue([
      tx({
        amount: 10000,
        verified: true,
        paidOn: new Date('2026-01-01T08:00:00.000Z'),
      }),
      tx({
        amount: 5000,
        verified: false,
        paidOn: new Date('2026-01-01T18:00:00.000Z'),
      }),
      tx({
        amount: 20000,
        verified: true,
        paidOn: new Date('2026-01-02T09:00:00.000Z'),
      }),
      tx({
        amount: 15000,
        verified: true,
        paidOn: new Date('2026-01-03T09:00:00.000Z'),
      }),
      tx({
        amount: 1000,
        verified: false,
        paidOn: new Date('2026-01-03T10:00:00.000Z'),
      }),
      tx({
        amount: 4000,
        verified: true,
        paidOn: new Date('2026-01-03T11:00:00.000Z'),
      }),
    ] satisfies Transaction[]);

    const summary = await service.summarize(
      'merchant-1',
      new Date('2026-01-01T00:00:00.000Z'),
      new Date('2026-01-03T23:59:59.000Z'),
    );

    expect(summary.transactionCount).toBe(6);
    expect(summary.grossInflow).toBe(55000);
    expect(summary.flaggedAmount).toBe(6000);
    expect(summary.verifiedRevenue).toBe(49000);
    // 100 - (6000/55000*100) - 0 thin-history penalty (6 >= 5 transactions), rounded
    expect(summary.revenueConfidenceScore).toBe(89);

    expect(summary.dailyTrend).toEqual([
      {
        date: new Date('2026-01-01T00:00:00.000Z'),
        grossInflow: 15000,
        verifiedRevenue: 10000,
      },
      {
        date: new Date('2026-01-02T00:00:00.000Z'),
        grossInflow: 20000,
        verifiedRevenue: 20000,
      },
      {
        date: new Date('2026-01-03T00:00:00.000Z'),
        grossInflow: 20000,
        verifiedRevenue: 19000,
      },
    ]);
  });

  it('returns a zeroed-out summary with a thin-history-penalized score for a merchant with no transactions', async () => {
    transactionsService.findAllForMerchantInRange.mockResolvedValue([]);

    const summary = await service.summarize(
      'merchant-1',
      new Date('2026-01-01T00:00:00.000Z'),
      new Date('2026-01-31T23:59:59.000Z'),
    );

    expect(summary.grossInflow).toBe(0);
    expect(summary.transactionCount).toBe(0);
    // 100 - 0 flagged-ratio (no gross inflow) - 20 max thin-history penalty
    expect(summary.revenueConfidenceScore).toBe(80);
    expect(summary.dailyTrend).toEqual([]);
  });

  it('never exceeds 100 or drops below 0', async () => {
    transactionsService.findAllForMerchantInRange.mockResolvedValue(
      Array.from({ length: 10 }, (_, i) =>
        tx({
          amount: 1000,
          verified: false,
          paidOn: new Date(`2026-01-0${(i % 9) + 1}T00:00:00.000Z`),
        }),
      ),
    );

    const summary = await service.summarize(
      'merchant-1',
      new Date('2026-01-01T00:00:00.000Z'),
      new Date('2026-01-31T23:59:59.000Z'),
    );

    expect(summary.revenueConfidenceScore).toBeGreaterThanOrEqual(0);
    expect(summary.revenueConfidenceScore).toBeLessThanOrEqual(100);
  });
});
