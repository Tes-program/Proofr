import { z } from 'zod';

/** Mongo ObjectId serialized as a 24-char hex string — every domain id uses this. */
export const ObjectIdStringSchema = z
  .string()
  .regex(/^[a-f0-9]{24}$/i, 'must be a 24-character hex ObjectId string');

export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;

/**
 * Builds a paginated-list response schema for a given item schema.
 * Every list endpoint in the API returns this exact envelope shape.
 */
export function paginatedResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
  return z.object({
    items: z.array(itemSchema),
    total: z.number().int().min(0),
    page: z.number().int().min(1),
    limit: z.number().int().min(1),
    hasMore: z.boolean(),
  });
}

export type PaginatedResponse<T> = {
  items: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
};
