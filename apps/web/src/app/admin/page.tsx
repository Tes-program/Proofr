import Link from 'next/link';
import { EmptyState } from '@/components/EmptyState';
import { Pagination } from '@/components/Pagination';
import { getAdminMerchants } from '@/lib/api';
import { totalPages } from '@/lib/format';

interface PageProps {
  searchParams: Promise<{ page?: string }>;
}

export default async function AdminMerchantsPage({ searchParams }: PageProps) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const result = await getAdminMerchants(page);

  return (
    <main className="mx-auto max-w-4xl p-8">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Merchants</h1>
        <Link href="/admin/fraud-queue" className="text-blue-600 underline">
          View fraud queue
        </Link>
      </div>

      {result.items.length === 0 ? (
        <EmptyState title="No merchants yet" message="Registered merchants will show up here." />
      ) : (
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b">
              <th className="py-2">Business</th>
              <th className="py-2">Email</th>
              <th className="py-2">KYC status</th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((merchant) => (
              <tr key={merchant.id} className="border-b" data-testid="merchant-row">
                <td className="py-2">{merchant.businessName}</td>
                <td className="py-2">{merchant.email}</td>
                <td className="py-2">{merchant.kycStatus}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <Pagination
        basePath="/admin"
        page={result.page}
        totalPages={totalPages(result.total, result.limit)}
      />
    </main>
  );
}
