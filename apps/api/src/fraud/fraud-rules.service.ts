import { Injectable } from '@nestjs/common';
import type { FraudFlagType } from '@proofr/shared-types';

/**
 * More than this many transactions landing for one merchant within the
 * window below is atypical for an informal merchant's normal payment
 * rhythm — a burst at this rate is cheap to produce with a test/bot script
 * and expensive for a human to legitimately generate, so it's worth a
 * manual-review flag even though it will occasionally catch a genuinely
 * busy sales day.
 */
export const VELOCITY_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
export const VELOCITY_THRESHOLD = 5;

/**
 * A lightweight, explainable proxy for circular-transfer wash revenue: the
 * same amount from the same source account repeating this many times in a
 * day is a pattern a legitimate customer relationship rarely produces, but
 * is exactly what "send money to myself, then send it back" round-tripping
 * looks like from the merchant's account statement.
 */
export const IDENTICAL_TRANSFERS_WINDOW_MS = 24 * 60 * 60 * 1000; // 24 hours
export const IDENTICAL_TRANSFERS_THRESHOLD = 4;

export interface FraudEvaluationInput {
  paymentSourceAccountNumber: string | null;
  /** Merchant's own reserved account numbers — a match here is self-funding. */
  merchantReservedAccountNumbers: string[];
  /** Count of this merchant's transactions within the trailing velocity window, inclusive of this one. */
  transactionsInVelocityWindow: number;
  /** Count of transactions with the same source account + amount within the trailing identical-transfer window, inclusive of this one. */
  identicalTransfersInWindow: number;
}

@Injectable()
export class FraudRulesService {
  evaluate(input: FraudEvaluationInput): FraudFlagType[] {
    const flags: FraudFlagType[] = [];

    if (
      input.paymentSourceAccountNumber &&
      input.merchantReservedAccountNumbers.includes(
        input.paymentSourceAccountNumber,
      )
    ) {
      flags.push('SELF_FUNDING');
    }

    if (input.transactionsInVelocityWindow >= VELOCITY_THRESHOLD) {
      flags.push('VELOCITY_SPIKE');
    }

    if (
      input.paymentSourceAccountNumber &&
      input.identicalTransfersInWindow >= IDENTICAL_TRANSFERS_THRESHOLD
    ) {
      flags.push('EXCESSIVE_IDENTICAL_TRANSFERS');
    }

    return flags;
  }
}
