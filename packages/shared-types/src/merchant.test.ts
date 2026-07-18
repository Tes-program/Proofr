import { describe, expect, it } from 'vitest';
import { KycStatusSchema, MerchantRegistrationInputSchema, MerchantSchema } from './merchant';

describe('MerchantSchema', () => {
  const valid = {
    id: '507f1f77bcf86cd799439011',
    businessName: 'Amaka Foods',
    ownerFullName: 'Amaka Obi',
    email: 'amaka@example.com',
    phone: '+2348012345678',
    kycStatus: 'SUBMITTED',
    monnifyAccountReference: 'PROOFR-REF-1',
    monnifyReservedAccounts: [
      { bankName: 'Wema Bank', accountNumber: '1234567890', accountName: 'Amaka Foods' },
    ],
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  it('parses a valid merchant', () => {
    const result = MerchantSchema.parse(valid);
    expect(result.businessName).toBe('Amaka Foods');
    expect(result.createdAt).toBeInstanceOf(Date);
  });

  it('rejects an invalid merchant (bad email, bad account number)', () => {
    expect(() =>
      MerchantSchema.parse({
        ...valid,
        email: 'not-an-email',
        monnifyReservedAccounts: [
          { bankName: 'Wema Bank', accountNumber: '123', accountName: 'Amaka Foods' },
        ],
      }),
    ).toThrow();
  });

  it('never accepts bvn/nin/passwordHash as part of the response shape', () => {
    const result = MerchantSchema.parse(valid);
    expect(result).not.toHaveProperty('bvn');
    expect(result).not.toHaveProperty('nin');
    expect(result).not.toHaveProperty('passwordHash');
  });
});

describe('KycStatusSchema', () => {
  it('accepts all four documented statuses', () => {
    for (const status of ['PENDING', 'SUBMITTED', 'VERIFIED', 'REJECTED']) {
      expect(KycStatusSchema.parse(status)).toBe(status);
    }
  });

  it('rejects an unknown status', () => {
    expect(() => KycStatusSchema.parse('APPROVED')).toThrow();
  });
});

describe('MerchantRegistrationInputSchema', () => {
  const valid = {
    businessName: 'Amaka Foods',
    ownerFullName: 'Amaka Obi',
    email: 'amaka@example.com',
    phone: '+2348012345678',
    password: 'supersecret123',
  };

  it('parses without bvn/nin (optional)', () => {
    expect(MerchantRegistrationInputSchema.parse(valid)).toMatchObject(valid);
  });

  it('parses with a valid 11-digit bvn', () => {
    expect(MerchantRegistrationInputSchema.parse({ ...valid, bvn: '12345678901' }).bvn).toBe(
      '12345678901',
    );
  });

  it('rejects a bvn that is not 11 digits', () => {
    expect(() => MerchantRegistrationInputSchema.parse({ ...valid, bvn: '123' })).toThrow();
  });

  it('rejects a password under 8 characters', () => {
    expect(() => MerchantRegistrationInputSchema.parse({ ...valid, password: 'short' })).toThrow();
  });
});
