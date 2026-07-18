import { z } from 'zod';
import { ObjectIdStringSchema } from './common';

export const DailyTrendPointSchema = z.object({
  date: z.coerce.date(),
  grossInflow: z.number().min(0),
  verifiedRevenue: z.number().min(0),
});
export type DailyTrendPoint = z.infer<typeof DailyTrendPointSchema>;

export const RevenueSummarySchema = z.object({
  merchantId: ObjectIdStringSchema,
  periodStart: z.coerce.date(),
  periodEnd: z.coerce.date(),
  grossInflow: z.number().min(0),
  verifiedRevenue: z.number().min(0),
  flaggedAmount: z.number().min(0),
  transactionCount: z.number().int().min(0),
  dailyTrend: z.array(DailyTrendPointSchema),
  revenueConfidenceScore: z.number().int().min(0).max(100),
});
export type RevenueSummary = z.infer<typeof RevenueSummarySchema>;
