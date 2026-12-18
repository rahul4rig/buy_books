import { BookCard } from './BookCard.jsx';

export function BookGrid({ books, onQuickPreview }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
      {books.map((book) => (
        <BookCard key={book.id} book={book} onQuickPreview={onQuickPreview} />
      ))}
    </div>
  );
}
