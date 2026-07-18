import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="mx-auto flex max-w-md flex-col items-center gap-4 p-8 text-center">
      <h1 className="text-2xl font-bold">PROOFR</h1>
      <p className="text-gray-600">Proof-of-Revenue for informal Nigerian merchants.</p>
      <div className="flex gap-4">
        <Link href="/lender" className="rounded bg-blue-600 px-4 py-2 font-semibold text-white">
          View a report (lender)
        </Link>
        <Link href="/admin" className="rounded border px-4 py-2 font-semibold">
          Admin
        </Link>
      </div>
    </main>
  );
}
