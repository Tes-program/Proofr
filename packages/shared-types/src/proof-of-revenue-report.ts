import { z } from 'zod';
import { ObjectIdStringSchema } from './common';
import { KycStatusSchema } from './merchant';
import { RevenueSummarySchema } from './revenue-summary';

/** Never add bvn, nin, email, or any other PII field to this snapshot. */
export const MerchantSnapshotSchema = z.object({
  businessName: z.string().min(1),
  kycStatus: KycStatusSchema,
});
export type MerchantSnapshot = z.infer<typeof MerchantSnapshotSchema>;

export const ProofOfRevenueReportSchema = z.object({
  id: ObjectIdStringSchema,
  merchantId: ObjectIdStringSchema,
  generatedAt: z.coerce.date(),
  merchant: MerchantSnapshotSchema,
  revenueSummary: RevenueSummarySchema,
  fraudFlagCount: z.number().int().min(0),
  shareableUrl: z.string().url(),
});
export type ProofOfRevenueReport = z.infer<typeof ProofOfRevenueReportSchema>;
