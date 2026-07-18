import type { FraudFlagType, Transaction } from '@proofr/shared-types';
import type { Types } from 'mongoose';

export interface TransactionSnapshotSource {
  _id: Types.ObjectId;
  merchantId: Types.ObjectId;
  monnifyTransactionReference: string;
  accountReference: string;
  amount: number;
  paymentSourceAccountNumber: string | null;
  paymentSourceAccountName: string | null;
  paymentSourceBankName: string | null;
  paidOn: Date;
  verified: boolean;
  fraudFlags: FraudFlagType[];
  rawPayload: Record<string, unknown>;
}

export function toTransactionDto(doc: TransactionSnapshotSource): Transaction {
  return {
    id: doc._id.toHexString(),
    merchantId: doc.merchantId.toHexString(),
    monnifyTransactionReference: doc.monnifyTransactionReference,
    accountReference: doc.accountReference,
    amount: doc.amount,
    paymentSourceAccountNumber: doc.paymentSourceAccountNumber,
    paymentSourceAccountName: doc.paymentSourceAccountName,
    paymentSourceBankName: doc.paymentSourceBankName,
    paidOn: doc.paidOn,
    verified: doc.verified,
    fraudFlags: doc.fraudFlags,
    rawPayload: doc.rawPayload,
  };
}
