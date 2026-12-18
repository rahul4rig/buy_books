import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { BookCard } from '../common/BookCard.jsx';
import { SearchBar } from '../common/SearchBar.jsx';

vi.mock('../../context/CartContext.jsx', () => ({
  useCart: () => ({
    addToCart: vi.fn(),
    toggleWishlist: vi.fn(),
    wishlistIds: new Set(),
  }),
}));

describe('Customer Frontend Components', () => {
  it('renders BookCard with title, author, discounted price, and quick preview', () => {
    const onQuickPreview = vi.fn();
    const book = {
      id: 'book-1',
      slug: 'the-editorial-mind',
      title: 'The Editorial Mind',
      author: 'A. Writer',
      cover_url: 'https://example.com/cover.jpg',
      format: 'both',
      price: 500,
      discount_percent: 20,
      average_rating: 4.8,
      ratings_count: 14,
      available_stock: 10,
      preview: { preview_pdf_url: 'https://example.com/sample.pdf' },
    };

    render(
      <MemoryRouter>
        <BookCard book={book} onQuickPreview={onQuickPreview} />
      </MemoryRouter>
    );

    expect(screen.getByText('The Editorial Mind')).toBeInTheDocument();
    expect(screen.getByText('A. Writer')).toBeInTheDocument();
    expect(screen.getAllByText('-20%').length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByText('Quick Preview'));
    expect(onQuickPreview).toHaveBeenCalledWith(book);
  });

  it('submits search query in SearchBar', () => {
    const onSearch = vi.fn();
    render(<SearchBar onSearch={onSearch} />);
    const input = screen.getByPlaceholderText(/Search by book title/i);
    fireEvent.change(input, { target: { value: 'Design Systems' } });
    fireEvent.submit(input.closest('form'));
    expect(onSearch).toHaveBeenCalledWith('Design Systems');
  });

  it('debounces onDebouncedChange and renders a single clear button', () => {
    vi.useFakeTimers();
    const onDebouncedChange = vi.fn();
    render(<SearchBar onDebouncedChange={onDebouncedChange} debounceMs={350} />);

    const input = screen.getByPlaceholderText(/Search by book title/i);
    expect(input).toHaveAttribute('type', 'text');

    fireEvent.change(input, { target: { value: 'Editorial' } });
    expect(screen.getAllByRole('button', { name: /clear search/i })).toHaveLength(1);
    expect(onDebouncedChange).not.toHaveBeenCalled();

    vi.advanceTimersByTime(349);
    expect(onDebouncedChange).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onDebouncedChange).toHaveBeenCalledTimes(1);
    expect(onDebouncedChange).toHaveBeenCalledWith('Editorial');

    vi.useRealTimers();
  });
});
