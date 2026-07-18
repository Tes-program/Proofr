import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ConfidenceBadge } from './ConfidenceBadge';

describe('ConfidenceBadge', () => {
  it('shows a green badge for a high score', () => {
    render(<ConfidenceBadge score={89} />);
    expect(screen.getByTestId('confidence-badge')).toHaveClass('bg-green-100');
    expect(screen.getByText('Confidence score: 89/100')).toBeInTheDocument();
  });

  it('shows a yellow badge for a mid-range score', () => {
    render(<ConfidenceBadge score={60} />);
    expect(screen.getByTestId('confidence-badge')).toHaveClass('bg-yellow-100');
  });

  it('shows a red badge for a low score', () => {
    render(<ConfidenceBadge score={20} />);
    expect(screen.getByTestId('confidence-badge')).toHaveClass('bg-red-100');
  });
});
