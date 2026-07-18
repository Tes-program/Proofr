import {
  computeMonnifySignature,
  verifyMonnifySignature,
} from './monnify-signature.util';

describe('monnify signature verification', () => {
  const secretKey = 'test-secret-key';
  const rawBody = JSON.stringify({
    eventType: 'SUCCESSFUL_TRANSACTION',
    eventData: { a: 1 },
  });

  it('accepts a correctly computed signature', () => {
    const signature = computeMonnifySignature(rawBody, secretKey);
    expect(verifyMonnifySignature(rawBody, signature, secretKey)).toBe(true);
  });

  it('rejects a tampered body against the original signature', () => {
    const signature = computeMonnifySignature(rawBody, secretKey);
    const tamperedBody = JSON.stringify({
      eventType: 'SUCCESSFUL_TRANSACTION',
      eventData: { a: 2 },
    });
    expect(verifyMonnifySignature(tamperedBody, signature, secretKey)).toBe(
      false,
    );
  });

  it('rejects a signature computed with the wrong secret', () => {
    const signature = computeMonnifySignature(rawBody, 'wrong-secret');
    expect(verifyMonnifySignature(rawBody, signature, secretKey)).toBe(false);
  });

  it('rejects a missing signature header', () => {
    expect(verifyMonnifySignature(rawBody, undefined, secretKey)).toBe(false);
  });

  it('rejects a malformed (non-hex, wrong-length) signature without throwing', () => {
    expect(
      verifyMonnifySignature(rawBody, 'not-a-valid-signature', secretKey),
    ).toBe(false);
  });
});
