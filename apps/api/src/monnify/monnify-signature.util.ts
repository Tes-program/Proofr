import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * NOT YET VERIFIED against a real Monnify sandbox webhook delivery. Modeled
 * from Monnify's documented scheme: HMAC-SHA512 of the raw JSON request body,
 * keyed with the account's Monnify secret key, hex-encoded, sent in a
 * `monnify-signature` header. Confirm the header name and algorithm against
 * a captured sandbox payload before relying on this for the live demo.
 */
export const MONNIFY_SIGNATURE_HEADER = 'monnify-signature';

export function computeMonnifySignature(
  rawBody: string,
  secretKey: string,
): string {
  return createHmac('sha512', secretKey).update(rawBody, 'utf8').digest('hex');
}

export function verifyMonnifySignature(
  rawBody: string,
  receivedSignature: string | undefined,
  secretKey: string,
): boolean {
  if (!receivedSignature) {
    return false;
  }
  const expected = computeMonnifySignature(rawBody, secretKey);
  const expectedBuffer = Buffer.from(expected, 'hex');
  const receivedBuffer = Buffer.from(receivedSignature, 'hex');
  if (expectedBuffer.length !== receivedBuffer.length) {
    return false;
  }
  return timingSafeEqual(expectedBuffer, receivedBuffer);
}
