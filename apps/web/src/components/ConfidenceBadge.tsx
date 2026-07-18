interface ConfidenceBadgeProps {
  score: number;
}

function colorForScore(score: number): string {
  if (score >= 80) return 'bg-green-100 text-green-800';
  if (score >= 50) return 'bg-yellow-100 text-yellow-800';
  return 'bg-red-100 text-red-800';
}

export function ConfidenceBadge({ score }: ConfidenceBadgeProps) {
  return (
    <span
      data-testid="confidence-badge"
      className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${colorForScore(score)}`}
    >
      Confidence score: {score}/100
    </span>
  );
}
