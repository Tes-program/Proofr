import { z } from 'zod';
import { ObjectIdStringSchema } from './common';
import { FraudFlagTypeSchema } from './transaction';

export const FraudQueueEntrySchema = z.object({
  transactionId: ObjectIdStringSchema,
  merchantId: ObjectIdStringSchema,
  merchantBusinessName: z.string(),
  amount: z.number().positive(),
  paidOn: z.coerce.date(),
  fraudFlags: z.array(FraudFlagTypeSchema).min(1),
});
export type FraudQueueEntry = z.infer<typeof FraudQueueEntrySchema>;
