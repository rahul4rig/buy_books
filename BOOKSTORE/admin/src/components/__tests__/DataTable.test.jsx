import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DataTable } from '../tables/DataTable.jsx';

describe('Admin DataTable Component', () => {
  it('renders rows and columns accurately', () => {
    const columns = [
      { key: 'title', label: 'Book' },
      { key: 'stock', label: 'Stock' },
    ];
    const rows = [{ id: '1', title: 'Clean Architecture', stock: 12 }];

    render(<DataTable columns={columns} rows={rows} />);
    expect(screen.getByText('Clean Architecture')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
  });

  it('renders empty state message when rows are empty', () => {
    render(<DataTable columns={[]} rows={[]} emptyMessage="No books found." />);
    expect(screen.getByText('No books found.')).toBeInTheDocument();
  });
});
