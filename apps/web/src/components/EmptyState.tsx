interface EmptyStateProps {
  title: string;
  message: string;
}

export function EmptyState({ title, message }: EmptyStateProps) {
  return (
    <div data-testid="empty-state" className="rounded-lg border border-dashed p-8 text-center">
      <p className="font-semibold">{title}</p>
      <p className="text-sm text-gray-500">{message}</p>
    </div>
  );
}
