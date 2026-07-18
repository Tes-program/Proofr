import type { DailyTrendPoint } from '@proofr/shared-types';
import { trendBarHeight } from '@/lib/format';

interface RevenueTrendChartProps {
  trend: DailyTrendPoint[];
}

/** Pure presentational chart — plain divs, no charting dependency. */
export function RevenueTrendChart({ trend }: RevenueTrendChartProps) {
  if (trend.length === 0) {
    return null;
  }

  return (
    <div data-testid="revenue-trend-chart" className="flex h-32 items-end gap-1">
      {trend.map((point) => (
        <div
          key={point.date.toISOString()}
          data-testid="trend-bar"
          className="flex-1 rounded-t bg-blue-600"
          style={{ height: trendBarHeight(point.grossInflow, trend) }}
          title={`${point.date.toLocaleDateString()}: ${point.grossInflow}`}
        />
      ))}
    </div>
  );
}
