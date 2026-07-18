import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RevenueTrendChart } from './RevenueTrendChart';

describe('RevenueTrendChart', () => {
  it('renders one bar per trend point', () => {
    render(
      <RevenueTrendChart
        trend={[
          { date: new Date('2026-01-01'), grossInflow: 10000, verifiedRevenue: 10000 },
          { date: new Date('2026-01-02'), grossInflow: 20000, verifiedRevenue: 20000 },
        ]}
      />,
    );

    expect(screen.getAllByTestId('trend-bar')).toHaveLength(2);
  });

  it('renders nothing for an empty trend, instead of a broken chart', () => {
    const { container } = render(<RevenueTrendChart trend={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
