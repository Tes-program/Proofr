import { formatNaira, trendBarHeight } from './format';

describe('formatNaira', () => {
  it('formats a whole-number amount with a naira sign and thousands separators', () => {
    expect(formatNaira(15000)).toBe('₦15,000');
  });

  it('formats zero', () => {
    expect(formatNaira(0)).toBe('₦0');
  });
});

describe('trendBarHeight', () => {
  const trend = [
    { date: new Date('2026-01-01'), grossInflow: 10000, verifiedRevenue: 10000 },
    { date: new Date('2026-01-02'), grossInflow: 20000, verifiedRevenue: 20000 },
    { date: new Date('2026-01-03'), grossInflow: 5000, verifiedRevenue: 5000 },
  ];

  it('gives the peak day the maximum bar height', () => {
    expect(trendBarHeight(20000, trend)).toBe(80);
  });

  it('gives a zero-value day the minimum bar height', () => {
    expect(trendBarHeight(0, trend)).toBe(4);
  });

  it('scales a mid-range value proportionally between min and max', () => {
    // 10000 / 20000 = 0.5 -> 4 + 0.5 * (80 - 4) = 42
    expect(trendBarHeight(10000, trend)).toBe(42);
  });

  it('does not divide by zero for an all-zero trend', () => {
    const zeroTrend = [{ date: new Date('2026-01-01'), grossInflow: 0, verifiedRevenue: 0 }];
    expect(Number.isFinite(trendBarHeight(0, zeroTrend))).toBe(true);
  });
});
