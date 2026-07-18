import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Pagination } from './Pagination';

describe('Pagination', () => {
  it('renders nothing when there is only one page', () => {
    const { container } = render(<Pagination basePath="/admin" page={1} totalPages={1} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('links to the next page but not previous on the first page', () => {
    render(<Pagination basePath="/admin" page={1} totalPages={3} />);
    expect(screen.getByText('Next').closest('a')).toHaveAttribute('href', '/admin?page=2');
    expect(screen.getByText('Previous').closest('a')).toBeNull();
  });

  it('links to both previous and next on a middle page', () => {
    render(<Pagination basePath="/admin" page={2} totalPages={3} />);
    expect(screen.getByText('Previous').closest('a')).toHaveAttribute('href', '/admin?page=1');
    expect(screen.getByText('Next').closest('a')).toHaveAttribute('href', '/admin?page=3');
  });

  it('links to previous but not next on the last page', () => {
    render(<Pagination basePath="/admin" page={3} totalPages={3} />);
    expect(screen.getByText('Next').closest('a')).toBeNull();
  });
});
