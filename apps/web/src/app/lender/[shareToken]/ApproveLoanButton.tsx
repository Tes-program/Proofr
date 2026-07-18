'use client';

import { useState } from 'react';

/** Deliberately UI-only — no real loan disbursement, see AGENTS.md §2. */
export function ApproveLoanButton() {
  const [approved, setApproved] = useState(false);

  return (
    <div className="mt-6">
      <button
        type="button"
        data-testid="approve-loan-button"
        disabled={approved}
        onClick={() => setApproved(true)}
        className="rounded bg-green-600 px-4 py-2 font-semibold text-white disabled:opacity-50"
      >
        {approved ? 'Loan approved (mock)' : 'Approve loan (mock)'}
      </button>
      <p className="mt-1 text-xs text-gray-400">Demo action only — no real loan is disbursed.</p>
    </div>
  );
}
