import { parseMonnifyPaidOn } from './monnify-date.util';

describe('parseMonnifyPaidOn', () => {
  it('parses a documented Monnify PM timestamp correctly', () => {
    const date = parseMonnifyPaidOn('27/09/2019 12:44:33 PM');
    expect(date.getFullYear()).toBe(2019);
    expect(date.getMonth()).toBe(8); // September, 0-indexed
    expect(date.getDate()).toBe(27);
    expect(date.getHours()).toBe(12);
    expect(date.getMinutes()).toBe(44);
  });

  it('parses a documented Monnify AM timestamp correctly (12 AM = midnight)', () => {
    const date = parseMonnifyPaidOn('01/01/2026 12:00:00 AM');
    expect(date.getHours()).toBe(0);
  });

  it('parses a 1 PM (13:00) timestamp correctly', () => {
    const date = parseMonnifyPaidOn('01/01/2026 01:00:00 PM');
    expect(date.getHours()).toBe(13);
  });

  it('falls back to native parsing for an ISO string', () => {
    const date = parseMonnifyPaidOn('2026-01-01T10:00:00.000Z');
    expect(date.getTime()).toBe(new Date('2026-01-01T10:00:00.000Z').getTime());
  });

  it('throws for a genuinely unparseable date string', () => {
    expect(() => parseMonnifyPaidOn('not-a-date')).toThrow();
  });
});
