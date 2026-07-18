import { describe, expect, it } from 'vitest';
import { FraudQueueEntrySchema } from './admin';

describe('FraudQueueEntrySchema', () => {
  const valid = {
    transactionId: '507f1f77bcf86cd799439011',
    merchantId: '507f1f77bcf86cd799439012',
    merchantBusinessName: 'Amaka Foods',
    amount: 15000,
    paidOn: '2026-01-01T10:00:00.000Z',
    fraudFlags: ['VELOCITY_SPIKE'],
  };

  it('parses a valid fraud queue entry', () => {
    expect(FraudQueueEntrySchema.parse(valid).merchantBusinessName).toBe('Amaka Foods');
  });

  it('rejects an entry with zero fraud flags (would not belong in the queue)', () => {
    expect(() => FraudQueueEntrySchema.parse({ ...valid, fraudFlags: [] })).toThrow();
  });
});
