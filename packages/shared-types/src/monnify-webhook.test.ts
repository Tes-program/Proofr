import { describe, expect, it } from 'vitest';
import { MonnifyWebhookPayloadSchema } from './monnify-webhook';

describe('MonnifyWebhookPayloadSchema', () => {
  const valid = {
    eventType: 'SUCCESSFUL_TRANSACTION',
    eventData: {
      transactionReference: 'MNFY|20260101|000001',
      paymentReference: 'PROOFR-PAY-1',
      amountPaid: '15000.00',
      paidOn: '01/01/2026 10:00:00 AM',
      paymentStatus: 'PAID',
      accountDetails: {
        accountName: 'John Doe',
        accountNumber: '0123456789',
        bankCode: '058',
      },
    },
  };

  it('parses a documented-shape sandbox-style payload', () => {
    const result = MonnifyWebhookPayloadSchema.parse(valid);
    expect(result.eventData.amountPaid).toBe(15000);
  });

  it('passes through unexpected extra fields instead of rejecting them', () => {
    const result = MonnifyWebhookPayloadSchema.parse({
      ...valid,
      someFutureMonnifyField: 'unknown-to-us',
      eventData: { ...valid.eventData, anotherNewField: true },
    });
    expect(result).toHaveProperty('someFutureMonnifyField');
  });

  it('rejects a payload missing the transaction reference', () => {
    expect(() =>
      MonnifyWebhookPayloadSchema.parse({
        eventType: 'SUCCESSFUL_TRANSACTION',
        eventData: { paymentReference: 'x', amountPaid: '1', paidOn: 'x', paymentStatus: 'PAID' },
      }),
    ).toThrow();
  });
});
