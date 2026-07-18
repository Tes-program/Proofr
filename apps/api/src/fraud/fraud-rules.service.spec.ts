import { FraudRulesService } from './fraud-rules.service';

describe('FraudRulesService', () => {
  const service = new FraudRulesService();

  const baseInput = {
    paymentSourceAccountNumber: '0123456789',
    merchantReservedAccountNumbers: ['1234567890'],
    transactionsInVelocityWindow: 1,
    identicalTransfersInWindow: 1,
  };

  it('flags nothing for a normal, isolated transaction', () => {
    expect(service.evaluate(baseInput)).toEqual([]);
  });

  describe('SELF_FUNDING', () => {
    it('flags when the payment source matches one of the merchant own reserved accounts', () => {
      const flags = service.evaluate({
        ...baseInput,
        paymentSourceAccountNumber: '1234567890',
      });
      expect(flags).toContain('SELF_FUNDING');
    });

    it('does not flag when the source account is unrelated to the merchant', () => {
      const flags = service.evaluate(baseInput);
      expect(flags).not.toContain('SELF_FUNDING');
    });

    it('does not flag when there is no known source account', () => {
      const flags = service.evaluate({
        ...baseInput,
        paymentSourceAccountNumber: null,
      });
      expect(flags).not.toContain('SELF_FUNDING');
    });
  });

  describe('VELOCITY_SPIKE', () => {
    it('flags at the threshold (5 transactions within the window)', () => {
      const flags = service.evaluate({
        ...baseInput,
        transactionsInVelocityWindow: 5,
      });
      expect(flags).toContain('VELOCITY_SPIKE');
    });

    it('does not flag just under the threshold', () => {
      const flags = service.evaluate({
        ...baseInput,
        transactionsInVelocityWindow: 4,
      });
      expect(flags).not.toContain('VELOCITY_SPIKE');
    });
  });

  describe('EXCESSIVE_IDENTICAL_TRANSFERS', () => {
    it('flags at the threshold (4 identical transfers within the window)', () => {
      const flags = service.evaluate({
        ...baseInput,
        identicalTransfersInWindow: 4,
      });
      expect(flags).toContain('EXCESSIVE_IDENTICAL_TRANSFERS');
    });

    it('does not flag just under the threshold', () => {
      const flags = service.evaluate({
        ...baseInput,
        identicalTransfersInWindow: 3,
      });
      expect(flags).not.toContain('EXCESSIVE_IDENTICAL_TRANSFERS');
    });

    it('does not flag when there is no known source account', () => {
      const flags = service.evaluate({
        ...baseInput,
        paymentSourceAccountNumber: null,
        identicalTransfersInWindow: 10,
      });
      expect(flags).not.toContain('EXCESSIVE_IDENTICAL_TRANSFERS');
    });
  });

  it('can raise multiple flags on the same transaction', () => {
    const flags = service.evaluate({
      paymentSourceAccountNumber: '1234567890',
      merchantReservedAccountNumbers: ['1234567890'],
      transactionsInVelocityWindow: 6,
      identicalTransfersInWindow: 5,
    });
    expect(flags).toEqual(
      expect.arrayContaining([
        'SELF_FUNDING',
        'VELOCITY_SPIKE',
        'EXCESSIVE_IDENTICAL_TRANSFERS',
      ]),
    );
  });
});
