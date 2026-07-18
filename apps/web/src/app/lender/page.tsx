'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { extractShareToken } from '@/lib/format';

export default function LenderEntryPage() {
  const router = useRouter();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  const onSubmit = (event: FormEvent): void => {
    event.preventDefault();
    const token = extractShareToken(value);
    if (!token) {
      setError('Paste a PROOFR report link or share code.');
      return;
    }
    setError(null);
    router.push(`/lender/${token}`);
  };

  return (
    <main className="mx-auto max-w-md p-8">
      <h1 className="mb-4 text-xl font-bold">View a Proof-of-Revenue report</h1>
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <input
          data-testid="share-token-input"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Paste the report link or code"
          className="rounded border p-2"
        />
        {error ? (
          <p className="text-sm text-red-600" data-testid="lender-entry-error">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          data-testid="view-report-button"
          className="rounded bg-blue-600 p-2 font-semibold text-white"
        >
          View report
        </button>
      </form>
    </main>
  );
}
