'use client';

/**
 * Catches any error thrown while rendering a route segment (e.g. the API
 * being unreachable). Never renders the raw error/stack — always one
 * generic, safe message with a retry action.
 */
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto max-w-md p-8 text-center" data-testid="error-state">
      <p className="mb-4 text-red-600">Something went wrong loading this page.</p>
      <button
        type="button"
        onClick={() => reset()}
        className="rounded bg-blue-600 px-4 py-2 font-semibold text-white"
      >
        Try again
      </button>
    </main>
  );
}
