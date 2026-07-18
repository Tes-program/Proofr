import { describe, expect, it } from 'vitest';
import { FraudFlagTypeSchema, TransactionSchema } from './transaction';

describe('TransactionSchema', () => {
  const valid = {
    id: '507f1f77bcf86cd799439011',
    merchantId: '507f1f77bcf86cd799439012',
    monnifyTransactionReference: 'MNFY|20260101|000001',
    accountReference: 'PROOFR-REF-1',
    amount: 15000,
    paymentSourceAccountNumber: '0123456789',
    paymentSourceAccountName: 'John Doe',
    paymentSourceBankName: 'GTBank',
    paidOn: '2026-01-01T10:00:00.000Z',
    verified: true,
    fraudFlags: [],
    rawPayload: { eventType: 'SUCCESSFUL_TRANSACTION' },
  };

  it('parses a valid transaction', () => {
    const result = TransactionSchema.parse(valid);
    expect(result.amount).toBe(15000);
    expect(result.paidOn).toBeInstanceOf(Date);
  });

  it('rejects a non-positive amount', () => {
    expect(() => TransactionSchema.parse({ ...valid, amount: 0 })).toThrow();
    expect(() => TransactionSchema.parse({ ...valid, amount: -5 })).toThrow();
  });

  it('rejects an unknown fraud flag type', () => {
    expect(() => TransactionSchema.parse({ ...valid, fraudFlags: ['NOT_A_REAL_FLAG'] })).toThrow();
  });

  it('accepts nullable payer details', () => {
    const result = TransactionSchema.parse({
      ...valid,
      paymentSourceAccountNumber: null,
      paymentSourceAccountName: null,
      paymentSourceBankName: null,
    });
    expect(result.paymentSourceAccountNumber).toBeNull();
  });
});

describe('FraudFlagTypeSchema', () => {
  it('accepts all four documented flag types', () => {
    for (const flag of [
      'CIRCULAR_TRANSFER',
      'SELF_FUNDING',
      'EXCESSIVE_IDENTICAL_TRANSFERS',
      'VELOCITY_SPIKE',
    ]) {
      expect(FraudFlagTypeSchema.parse(flag)).toBe(flag);
    }
  });
});
