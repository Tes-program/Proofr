import { z } from 'zod';
import { ObjectIdStringSchema } from './common';

/**
 * KYC is never auto-VERIFIED — Monnify's Verification API is Live-only and
 * costs money per call, which is out of scope for this build. BVN/NIN are
 * passed straight through to the reserve-account call and status stops at
 * SUBMITTED. See AGENTS.md §2.
 */
export const KycStatusSchema = z.enum(['PENDING', 'SUBMITTED', 'VERIFIED', 'REJECTED']);
export type KycStatus = z.infer<typeof KycStatusSchema>;

export const ReservedAccountSchema = z.object({
  bankName: z.string().min(1),
  accountNumber: z.string().regex(/^\d{10}$/, 'must be a 10-digit NUBAN'),
  accountName: z.string().min(1),
});
export type ReservedAccount = z.infer<typeof ReservedAccountSchema>;

/** Domain/response shape — deliberately excludes passwordHash, bvn, and nin. */
export const MerchantSchema = z.object({
  id: ObjectIdStringSchema,
  businessName: z.string().min(1),
  ownerFullName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(1),
  kycStatus: KycStatusSchema,
  monnifyAccountReference: z.string().nullable(),
  monnifyReservedAccounts: z.array(ReservedAccountSchema),
  createdAt: z.coerce.date(),
});
export type Merchant = z.infer<typeof MerchantSchema>;

/** Registration input DTO — the only place bvn/nin/password ever appear together. */
export const MerchantRegistrationInputSchema = z.object({
  businessName: z.string().min(1).max(200),
  ownerFullName: z.string().min(1).max(200),
  email: z.string().email(),
  phone: z.string().min(7).max(15),
  password: z.string().min(8).max(128),
  bvn: z
    .string()
    .regex(/^\d{11}$/, 'BVN must be 11 digits')
    .optional(),
  nin: z
    .string()
    .regex(/^\d{11}$/, 'NIN must be 11 digits')
    .optional(),
});
export type MerchantRegistrationInput = z.infer<typeof MerchantRegistrationInputSchema>;
