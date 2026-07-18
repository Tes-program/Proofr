import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { FraudFlagType } from '@proofr/shared-types';
import { Document, Types } from 'mongoose';

const FRAUD_FLAG_VALUES: FraudFlagType[] = [
  'CIRCULAR_TRANSFER',
  'SELF_FUNDING',
  'EXCESSIVE_IDENTICAL_TRANSFERS',
  'VELOCITY_SPIKE',
];

@Schema({ collection: 'transactions' })
export class TransactionEntity {
  @Prop({ type: Types.ObjectId, ref: 'MerchantEntity', required: true })
  merchantId!: Types.ObjectId;

  /** Idempotency key — a duplicate webhook delivery must never create a second document. */
  @Prop({ required: true, unique: true })
  monnifyTransactionReference!: string;

  @Prop({ required: true })
  accountReference!: string;

  @Prop({ required: true, min: 0 })
  amount!: number;

  @Prop({ type: String, default: null })
  paymentSourceAccountNumber!: string | null;

  @Prop({ type: String, default: null })
  paymentSourceAccountName!: string | null;

  @Prop({ type: String, default: null })
  paymentSourceBankName!: string | null;

  @Prop({ required: true })
  paidOn!: Date;

  @Prop({ required: true, default: true })
  verified!: boolean;

  @Prop({ type: [String], enum: FRAUD_FLAG_VALUES, default: [] })
  fraudFlags!: FraudFlagType[];

  /** Stored for audit only — never re-derive ingested fields from this later. */
  @Prop({ type: Object, required: true })
  rawPayload!: Record<string, unknown>;
}

export type TransactionDocument = TransactionEntity &
  Document & { _id: Types.ObjectId };
export const TransactionSchema =
  SchemaFactory.createForClass(TransactionEntity);

// merchantId + paidOn: transaction list pages and the velocity-window count query.
TransactionSchema.index({ merchantId: 1, paidOn: -1 });
// Supports the excessive-identical-transfers fraud check.
TransactionSchema.index({
  merchantId: 1,
  paymentSourceAccountNumber: 1,
  amount: 1,
  paidOn: 1,
});
// Supports the admin fraud queue (filter to transactions with at least one flag).
TransactionSchema.index({ fraudFlags: 1 });
