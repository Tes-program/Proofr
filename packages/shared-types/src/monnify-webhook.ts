import { z } from 'zod';

/**
 * IMPORTANT — NOT YET VERIFIED AGAINST A REAL SANDBOX PAYLOAD.
 *
 * The build instructions require registering a real ngrok webhook against
 * the Monnify sandbox and deriving this schema from an actual received
 * payload before relying on it. That step needs live Monnify sandbox
 * credentials and a reachable public URL, neither of which this environment
 * has, so this schema is instead modeled from Monnify's publicly documented
 * reserved-account webhook shape (transactionReference, paymentReference,
 * amountPaid, paidOn, accountDetails, eventType: SUCCESSFUL_TRANSACTION).
 *
 * `.passthrough()` is used deliberately so unexpected real-world fields don't
 * break ingestion — but every field below MUST be confirmed (names, casing,
 * nesting) against a captured sandbox payload before demo day. Flag this to
 * the team; do not treat it as done.
 */
export const MonnifyWebhookPayloadSchema = z
  .object({
    eventType: z.string(),
    eventData: z
      .object({
        transactionReference: z.string().min(1),
        paymentReference: z.string().min(1),
        amountPaid: z.coerce.number(),
        totalPayable: z.coerce.number().optional(),
        paidOn: z.string().min(1),
        paymentStatus: z.string(),
        paymentMethod: z.string().optional(),
        currency: z.string().optional(),
        product: z
          .object({
            type: z.string().optional(),
            reference: z.string().optional(),
          })
          .partial()
          .optional(),
        accountDetails: z
          .object({
            accountName: z.string().optional(),
            accountNumber: z.string().optional(),
            bankCode: z.string().optional(),
          })
          .partial()
          .passthrough()
          .optional(),
        customer: z
          .object({
            email: z.string().optional(),
            name: z.string().optional(),
          })
          .partial()
          .optional(),
      })
      .passthrough(),
  })
  .passthrough();
export type MonnifyWebhookPayload = z.infer<typeof MonnifyWebhookPayloadSchema>;
