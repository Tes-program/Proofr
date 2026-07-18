import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ApproveLoanButton } from './ApproveLoanButton';

describe('ApproveLoanButton', () => {
  it('is clearly labeled as a mock action and toggles to an approved, disabled state on click', () => {
    render(<ApproveLoanButton />);

    const button = screen.getByTestId('approve-loan-button');
    expect(button).toHaveTextContent('Approve loan (mock)');
    expect(screen.getByText(/no real loan is disbursed/i)).toBeInTheDocument();

    fireEvent.click(button);

    expect(button).toHaveTextContent('Loan approved (mock)');
    expect(button).toBeDisabled();
  });
});
