import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import LenderEntryPage from './page';

const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

describe('LenderEntryPage', () => {
  it('navigates to /lender/<token> for a bare token', () => {
    push.mockClear();
    render(<LenderEntryPage />);

    fireEvent.change(screen.getByTestId('share-token-input'), { target: { value: 'abc123' } });
    fireEvent.click(screen.getByTestId('view-report-button'));

    expect(push).toHaveBeenCalledWith('/lender/abc123');
  });

  it('extracts the token from a full pasted URL', () => {
    push.mockClear();
    render(<LenderEntryPage />);

    fireEvent.change(screen.getByTestId('share-token-input'), {
      target: { value: 'https://proofr.app/lender/abc123' },
    });
    fireEvent.click(screen.getByTestId('view-report-button'));

    expect(push).toHaveBeenCalledWith('/lender/abc123');
  });

  it('shows an error and does not navigate for empty input', () => {
    push.mockClear();
    render(<LenderEntryPage />);

    fireEvent.click(screen.getByTestId('view-report-button'));

    expect(screen.getByTestId('lender-entry-error')).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });
});
