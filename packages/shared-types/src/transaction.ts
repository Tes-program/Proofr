import { z } from 'zod';
import { ObjectIdStringSchema } from './common';

/**
 * CIRCULAR_TRANSFER is modeled here for completeness but is not detected by a
 * dedicated rule in this build — EXCESSIVE_IDENTICAL_TRANSFERS is used as a
 * lightweight, explainable proxy for it. See AGENTS.md and the fraud-rules
 * module for the three rules that are actually implemented.
 */
export const FraudFlagTypeSchema = z.enum([
  'CIRCULAR_TRANSFER',
  'SELF_FUNDING',
  'EXCESSIVE_IDENTICAL_TRANSFERS',
  'VELOCITY_SPIKE',
]);
export type FraudFlagType = z.infer<typeof FraudFlagTypeSchema>;

export const TransactionSchema = z.object({
  id: ObjectIdStringSchema,
  merchantId: ObjectIdStringSchema,
  /** Monnify's transaction reference — the idempotency key for ingestion. */
  monnifyTransactionReference: z.string().min(1),
  accountReference: z.string().min(1),
  amount: z.number().positive(),
  paymentSourceAccountNumber: z.string().nullable(),
  paymentSourceAccountName: z.string().nullable(),
  paymentSourceBankName: z.string().nullable(),
  paidOn: z.coerce.date(),
  verified: z.boolean(),
  fraudFlags: z.array(FraudFlagTypeSchema),
  /** Raw webhook body, stored for audit only — never re-derive fields from it. */
  rawPayload: z.record(z.string(), z.unknown()),
});
export type Transaction = z.infer<typeof TransactionSchema>;
