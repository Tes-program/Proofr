import { notFound } from 'next/navigation';
import { ConfidenceBadge } from '@/components/ConfidenceBadge';
import { RevenueTrendChart } from '@/components/RevenueTrendChart';
import { formatNaira } from '@/lib/format';
import { getPublicReport, NotFoundApiError } from '@/lib/api';
import { ApproveLoanButton } from './ApproveLoanButton';

interface PageProps {
  params: Promise<{ shareToken: string }>;
}

export default async function LenderReportPage({ params }: PageProps) {
  const { shareToken } = await params;

  let report;
  try {
    report = await getPublicReport(shareToken);
  } catch (error) {
    if (error instanceof NotFoundApiError) {
      notFound();
    }
    throw error;
  }

  const { merchant, revenueSummary } = report;

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold" data-testid="report-business-name">
        {merchant.businessName}
      </h1>
      <p className="mb-4 text-sm text-gray-500">KYC status: {merchant.kycStatus}</p>

      <ConfidenceBadge score={revenueSummary.revenueConfidenceScore} />

      <dl className="mt-6 grid grid-cols-2 gap-4">
        <Stat label="Gross inflow" value={formatNaira(revenueSummary.grossInflow)} />
        <Stat label="Verified revenue" value={formatNaira(revenueSummary.verifiedRevenue)} />
        <Stat label="Flagged amount" value={formatNaira(revenueSummary.flaggedAmount)} />
        <Stat label="Transactions" value={String(revenueSummary.transactionCount)} />
      </dl>

      <h2 className="mt-8 mb-2 text-lg font-semibold">Daily trend</h2>
      <RevenueTrendChart trend={revenueSummary.dailyTrend} />

      <p className="mt-6 text-sm text-gray-600" data-testid="fraud-flag-count">
        {report.fraudFlagCount} flagged transaction{report.fraudFlagCount === 1 ? '' : 's'} in this
        period.
      </p>

      <ApproveLoanButton />
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase text-gray-400">{label}</dt>
      <dd className="text-lg font-semibold">{value}</dd>
    </div>
  );
}
