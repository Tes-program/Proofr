import {
  ProofOfRevenueReportSchema,
  RevenueSummarySchema,
  type ProofOfRevenueReport,
  type RevenueSummary,
} from '@proofr/shared-types';
import { apiFetch } from './client';

export function getRevenueSummary(merchantId: string, token: string): Promise<RevenueSummary> {
  return apiFetch(`/merchants/${merchantId}/revenue-summary`, RevenueSummarySchema, { token });
}

export function generateReport(merchantId: string, token: string): Promise<ProofOfRevenueReport> {
  return apiFetch(`/merchants/${merchantId}/reports`, ProofOfRevenueReportSchema, {
    method: 'POST',
    token,
  });
}
