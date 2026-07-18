import Link from 'next/link';

interface PaginationProps {
  basePath: string;
  page: number;
  totalPages: number;
}

/** Server-renderable — plain <Link>s, no client JS needed for pagination. */
export function Pagination({ basePath, page, totalPages }: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <div className="mt-6 flex items-center gap-4" data-testid="pagination">
      {page > 1 ? (
        <Link href={`${basePath}?page=${page - 1}`} className="text-blue-600 underline">
          Previous
        </Link>
      ) : (
        <span className="text-gray-300">Previous</span>
      )}
      <span data-testid="pagination-status">
        Page {page} of {totalPages}
      </span>
      {page < totalPages ? (
        <Link href={`${basePath}?page=${page + 1}`} className="text-blue-600 underline">
          Next
        </Link>
      ) : (
        <span className="text-gray-300">Next</span>
      )}
    </div>
  );
}
