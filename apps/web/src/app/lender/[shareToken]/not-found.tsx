import Link from 'next/link';

export default function ReportNotFound() {
  return (
    <main className="mx-auto max-w-2xl p-8" data-testid="report-not-found">
      <h1 className="text-xl font-bold">Report not found</h1>
      <p className="mt-2 text-gray-600">
        This report link doesn&apos;t exist or has expired. Double-check the link with the merchant
        who shared it.
      </p>
      <Link href="/lender" className="mt-4 inline-block text-blue-600 underline">
        Try another link
      </Link>
    </main>
  );
}
