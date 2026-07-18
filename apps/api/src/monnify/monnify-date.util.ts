/**
 * Monnify's documented webhook `paidOn` format is `DD/MM/YYYY hh:mm:ss AM/PM`
 * (e.g. "27/09/2019 12:44:33 PM") — not verified against a live payload, see
 * the caveat on MonnifyWebhookPayloadSchema. `new Date(string)` can't parse
 * this format reliably, so it's parsed explicitly; any other format falls
 * back to the native parser rather than silently producing an Invalid Date.
 */
const MONNIFY_DATE_PATTERN =
  /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2}):(\d{2}) (AM|PM)$/;

export function parseMonnifyPaidOn(value: string): Date {
  const match = MONNIFY_DATE_PATTERN.exec(value);
  if (!match) {
    const fallback = new Date(value);
    if (Number.isNaN(fallback.getTime())) {
      throw new Error(`Unrecognized Monnify paidOn date format: "${value}"`);
    }
    return fallback;
  }

  // Each group is guaranteed present by MONNIFY_DATE_PATTERN matching above;
  // noUncheckedIndexedAccess just can't see that guarantee through .exec().
  const day = match[1] as string;
  const month = match[2] as string;
  const year = match[3] as string;
  const rawHour = match[4] as string;
  const minute = match[5] as string;
  const second = match[6] as string;
  const meridiem = match[7] as string;

  let hour = Number(rawHour) % 12;
  if (meridiem === 'PM') {
    hour += 12;
  }

  return new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    hour,
    Number(minute),
    Number(second),
  );
}
