import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { DailyTrendPoint, KycStatus } from '@proofr/shared-types';
import { Document, Types } from 'mongoose';

@Schema({ _id: false })
class MerchantSnapshotSubdocument {
  @Prop({ required: true })
  businessName!: string;

  @Prop({
    type: String,
    required: true,
    enum: ['PENDING', 'SUBMITTED', 'VERIFIED', 'REJECTED'],
  })
  kycStatus!: KycStatus;
}

@Schema({ _id: false })
class RevenueSummarySubdocument {
  @Prop({ required: true })
  periodStart!: Date;

  @Prop({ required: true })
  periodEnd!: Date;

  @Prop({ required: true })
  grossInflow!: number;

  @Prop({ required: true })
  verifiedRevenue!: number;

  @Prop({ required: true })
  flaggedAmount!: number;

  @Prop({ required: true })
  transactionCount!: number;

  @Prop({
    type: [{ date: Date, grossInflow: Number, verifiedRevenue: Number }],
    default: [],
  })
  dailyTrend!: DailyTrendPoint[];

  @Prop({ required: true, min: 0, max: 100 })
  revenueConfidenceScore!: number;
}

@Schema({ collection: 'reports' })
export class ReportEntity {
  @Prop({ type: Types.ObjectId, ref: 'MerchantEntity', required: true })
  merchantId!: Types.ObjectId;

  @Prop({ required: true })
  generatedAt!: Date;

  @Prop({ type: MerchantSnapshotSubdocument, required: true })
  merchant!: MerchantSnapshotSubdocument;

  @Prop({ type: RevenueSummarySubdocument, required: true })
  revenueSummary!: RevenueSummarySubdocument;

  @Prop({ required: true })
  fraudFlagCount!: number;

  /** Opaque random token — the only thing a lender needs to view a report. */
  @Prop({ required: true, unique: true })
  shareToken!: string;
}

export type ReportDocument = ReportEntity & Document & { _id: Types.ObjectId };
export const ReportSchema = SchemaFactory.createForClass(ReportEntity);

ReportSchema.index({ merchantId: 1, generatedAt: -1 });
