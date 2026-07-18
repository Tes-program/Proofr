import {
  FraudQueueEntrySchema,
  MerchantSchema,
  ProofOfRevenueReportSchema,
  paginatedResponseSchema,
  type FraudQueueEntry,
  type Merchant,
  type PaginatedResponse,
  type ProofOfRevenueReport,
} from '@proofr/shared-types';
import type { ZodType } from 'zod';

/**
 * Server-only config — never exposed to the client bundle (no NEXT_PUBLIC_
 * prefix). The admin portal has no login of its own for this hackathon
 * build: it holds the shared admin key server-side and sends it on every
 * request. A real deployment would need its own admin auth in front of
 * these routes.
 */
const API_URL = process.env['API_URL'] ?? 'http://localhost:3001';
const ADMIN_API_KEY = process.env['ADMIN_API_KEY'] ?? '';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export class NotFoundApiError extends ApiError {
  constructor() {
    super(404, 'Not found');
    this.name = 'NotFoundApiError';
  }
}

async function apiFetch<T>(path: string, schema: ZodType<T>, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...init, cache: 'no-store' });
  } catch {
    throw new ApiError(0, 'Could not reach the PROOFR API.');
  }

  if (response.status === 404) {
    throw new NotFoundApiError();
  }
  if (!response.ok) {
    throw new ApiError(response.status, `Request to ${path} failed with status ${response.status}`);
  }

  const json: unknown = await response.json();
  const result = schema.safeParse(json);
  if (!result.success) {
    throw new ApiError(response.status, 'The API returned an unexpected response shape.');
  }
  return result.data;
}

export function getPublicReport(shareToken: string): Promise<ProofOfRevenueReport> {
  return apiFetch(`/reports/public/${encodeURIComponent(shareToken)}`, ProofOfRevenueReportSchema);
}

export function getAdminMerchants(page: number, limit = 20): Promise<PaginatedResponse<Merchant>> {
  return apiFetch(
    `/merchants?page=${page}&limit=${limit}`,
    paginatedResponseSchema(MerchantSchema),
    {
      headers: { 'x-admin-key': ADMIN_API_KEY },
    },
  );
}

export function getFraudQueue(
  page: number,
  limit = 20,
): Promise<PaginatedResponse<FraudQueueEntry>> {
  return apiFetch(
    `/admin/fraud-queue?page=${page}&limit=${limit}`,
    paginatedResponseSchema(FraudQueueEntrySchema),
    { headers: { 'x-admin-key': ADMIN_API_KEY } },
  );
}
