import type { PaginatedResponse, PaginationQuery } from '@proofr/shared-types';

/**
 * Builds the one consistent paginated-response envelope every list endpoint
 * returns. `total` and `items` are expected to come from a single count +
 * a single find (never a query per item).
 */
export function buildPaginatedResponse<T>(
  items: T[],
  total: number,
  { page, limit }: PaginationQuery,
): PaginatedResponse<T> {
  return {
    items,
    total,
    page,
    limit,
    hasMore: page * limit < total,
  };
}

export function paginationSkip({ page, limit }: PaginationQuery): number {
  return (page - 1) * limit;
}
