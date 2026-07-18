import type {
  KycStatus,
  Merchant,
  ReservedAccount,
} from '@proofr/shared-types';
import type { Types } from 'mongoose';

/**
 * Structurally matches both a hydrated MerchantDocument and a plain
 * `.lean()` result, so callers never need an `as` cast to bridge the two.
 */
export interface MerchantSnapshotSource {
  _id: Types.ObjectId;
  businessName: string;
  ownerFullName: string;
  email: string;
  phone: string;
  kycStatus: KycStatus;
  monnifyAccountReference: string | null;
  monnifyReservedAccounts: ReservedAccount[];
  createdAt: Date;
}

/**
 * The one place a MerchantEntity becomes a public Merchant. Deliberately
 * allow-lists fields — passwordHash, bvn, and nin never make it past this
 * function, no matter what gets added to the schema later.
 */
export function toMerchantDto(doc: MerchantSnapshotSource): Merchant {
  return {
    id: doc._id.toHexString(),
    businessName: doc.businessName,
    ownerFullName: doc.ownerFullName,
    email: doc.email,
    phone: doc.phone,
    kycStatus: doc.kycStatus,
    monnifyAccountReference: doc.monnifyAccountReference,
    // Mapped into plain objects — a hydrated Mongoose document exposes this
    // as a DocumentArray of subdocuments, never a plain array of ReservedAccount.
    monnifyReservedAccounts: doc.monnifyReservedAccounts.map((account) => ({
      bankName: account.bankName,
      accountNumber: account.accountNumber,
      accountName: account.accountName,
    })),
    createdAt: doc.createdAt,
  };
}
