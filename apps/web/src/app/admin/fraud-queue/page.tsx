import { EmptyState } from '@/components/EmptyState';
import { Pagination } from '@/components/Pagination';
import { getFraudQueue } from '@/lib/api';
import { formatNaira, totalPages } from '@/lib/format';

interface PageProps {
  searchParams: Promise<{ page?: string }>;
}

export default async function FraudQueuePage({ searchParams }: PageProps) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const result = await getFraudQueue(page);

  return (
    <main className="mx-auto max-w-4xl p-8">
      <h1 className="mb-4 text-2xl font-bold">Fraud queue</h1>

      {result.items.length === 0 ? (
        <EmptyState
          title="Nothing flagged"
          message="No transactions have been flagged for review."
        />
      ) : (
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b">
              <th className="py-2">Merchant</th>
              <th className="py-2">Amount</th>
              <th className="py-2">Paid on</th>
              <th className="py-2">Reason(s)</th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((entry) => (
              <tr key={entry.transactionId} className="border-b" data-testid="fraud-queue-row">
                <td className="py-2">{entry.merchantBusinessName}</td>
                <td className="py-2">{formatNaira(entry.amount)}</td>
                <td className="py-2">{entry.paidOn.toLocaleDateString()}</td>
                <td className="py-2">{entry.fraudFlags.join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <Pagination
        basePath="/admin/fraud-queue"
        page={result.page}
        totalPages={totalPages(result.total, result.limit)}
      />
    </main>
  );
}
