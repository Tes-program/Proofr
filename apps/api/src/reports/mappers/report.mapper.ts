import type {
  DailyTrendPoint,
  KycStatus,
  ProofOfRevenueReport,
} from '@proofr/shared-types';
import type { Types } from 'mongoose';

export interface ReportSnapshotSource {
  _id: Types.ObjectId;
  merchantId: Types.ObjectId;
  generatedAt: Date;
  merchant: { businessName: string; kycStatus: KycStatus };
  revenueSummary: {
    periodStart: Date;
    periodEnd: Date;
    grossInflow: number;
    verifiedRevenue: number;
    flaggedAmount: number;
    transactionCount: number;
    dailyTrend: DailyTrendPoint[];
    revenueConfidenceScore: number;
  };
  fraudFlagCount: number;
  shareToken: string;
}

/**
 * The one place a ReportEntity becomes a public ProofOfRevenueReport. Only
 * businessName + kycStatus ever leave the merchant snapshot — no email,
 * bvn, nin, or passwordHash, no matter what's added to the schema later.
 */
export function toReportDto(
  doc: ReportSnapshotSource,
  webBaseUrl: string,
): ProofOfRevenueReport {
  return {
    id: doc._id.toHexString(),
    merchantId: doc.merchantId.toHexString(),
    generatedAt: doc.generatedAt,
    merchant: {
      businessName: doc.merchant.businessName,
      kycStatus: doc.merchant.kycStatus,
    },
    revenueSummary: {
      merchantId: doc.merchantId.toHexString(),
      periodStart: doc.revenueSummary.periodStart,
      periodEnd: doc.revenueSummary.periodEnd,
      grossInflow: doc.revenueSummary.grossInflow,
      verifiedRevenue: doc.revenueSummary.verifiedRevenue,
      flaggedAmount: doc.revenueSummary.flaggedAmount,
      transactionCount: doc.revenueSummary.transactionCount,
      dailyTrend: doc.revenueSummary.dailyTrend,
      revenueConfidenceScore: doc.revenueSummary.revenueConfidenceScore,
    },
    fraudFlagCount: doc.fraudFlagCount,
    shareableUrl: `${webBaseUrl}/lender/${doc.shareToken}`,
  };
}
