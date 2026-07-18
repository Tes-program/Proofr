import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md p-8 text-center" data-testid="global-not-found">
      <h1 className="text-xl font-bold">Page not found</h1>
      <p className="mt-2 text-gray-600">That page doesn&apos;t exist.</p>
      <Link href="/" className="mt-4 inline-block text-blue-600 underline">
        Back home
      </Link>
    </main>
  );
}
