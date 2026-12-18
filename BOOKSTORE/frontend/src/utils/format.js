export function formatCurrency(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(num);
}

export function getBookPriceDetails(book, selectedFormat = 'physical') {
  const base =
    selectedFormat === 'digital' && book.digital_price !== null && book.digital_price !== undefined
      ? Number(book.digital_price)
      : Number(book.price || 0);
  const discountPercent = Number(book.discount_percent || 0);
  const finalPrice = Math.round(base * (1 - discountPercent / 100) * 100) / 100;
  return {
    originalPrice: base,
    discountPercent,
    finalPrice,
    hasDiscount: discountPercent > 0,
  };
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
