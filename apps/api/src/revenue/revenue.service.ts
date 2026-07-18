import { Injectable } from '@nestjs/common';
import type {
  DailyTrendPoint,
  RevenueSummary,
  Transaction,
} from '@proofr/shared-types';
import { TransactionsService } from '../transactions/transactions.service';

/** Below this many transactions, a lucky single payment can't produce a perfect score. */
const THIN_HISTORY_TRANSACTION_THRESHOLD = 5;
/** Max points deducted for having zero transaction history. */
const THIN_HISTORY_MAX_PENALTY = 20;

@Injectable()
export class RevenueService {
  constructor(private readonly transactionsService: TransactionsService) {}

  async summarize(
    merchantId: string,
    periodStart: Date,
    periodEnd: Date,
  ): Promise<RevenueSummary> {
    // In-memory reduction — fine at hackathon transaction volumes. Flagging
    // per AGENTS.md: move this to a Mongo aggregation pipeline once a
    // merchant's transaction history is large enough for this to matter.
    const transactions =
      await this.transactionsService.findAllForMerchantInRange(
        merchantId,
        periodStart,
        periodEnd,
      );

    return {
      merchantId,
      periodStart,
      periodEnd,
      grossInflow: sumAmounts(transactions),
      verifiedRevenue: sumAmounts(transactions.filter((t) => t.verified)),
      flaggedAmount: sumAmounts(transactions.filter((t) => !t.verified)),
      transactionCount: transactions.length,
      dailyTrend: buildDailyTrend(transactions),
      revenueConfidenceScore: computeConfidenceScore(transactions),
    };
  }
}

function sumAmounts(transactions: Transaction[]): number {
  return transactions.reduce((total, t) => total + t.amount, 0);
}

function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function buildDailyTrend(transactions: Transaction[]): DailyTrendPoint[] {
  const byDay = new Map<string, DailyTrendPoint>();

  for (const transaction of transactions) {
    const key = dateKey(transaction.paidOn);
    const existing = byDay.get(key) ?? {
      date: new Date(`${key}T00:00:00.000Z`),
      grossInflow: 0,
      verifiedRevenue: 0,
    };
    existing.grossInflow += transaction.amount;
    if (transaction.verified) {
      existing.verifiedRevenue += transaction.amount;
    }
    byDay.set(key, existing);
  }

  return Array.from(byDay.values()).sort(
    (a, b) => a.date.getTime() - b.date.getTime(),
  );
}

/**
 * Confidence score formula (documented here because a lender or judge will
 * ask how the number was derived):
 *
 *   score = 100
 *         - (flaggedAmount / grossInflow * 100)        // fraud-flag penalty
 *         - thinHistoryPenalty                          // see below
 *   clamped to [0, 100], rounded to the nearest integer.
 *
 * thinHistoryPenalty scales linearly from 0 (at 5+ transactions) up to 20
 * (at 0 transactions) — so a single lucky payment with zero flags can't
 * produce a perfect 100; a merchant needs a track record, not just a lack
 * of fraud signals.
 */
function computeConfidenceScore(transactions: Transaction[]): number {
  const grossInflow = sumAmounts(transactions);
  const flaggedAmount = sumAmounts(transactions.filter((t) => !t.verified));

  const flaggedRatioPenalty =
    grossInflow > 0 ? (flaggedAmount / grossInflow) * 100 : 0;

  const transactionCount = transactions.length;
  const thinHistoryPenalty =
    transactionCount >= THIN_HISTORY_TRANSACTION_THRESHOLD
      ? 0
      : ((THIN_HISTORY_TRANSACTION_THRESHOLD - transactionCount) /
          THIN_HISTORY_TRANSACTION_THRESHOLD) *
        THIN_HISTORY_MAX_PENALTY;

  const rawScore = 100 - flaggedRatioPenalty - thinHistoryPenalty;
  return Math.round(Math.min(100, Math.max(0, rawScore)));
}
