export function roundCurrency(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function computeEffectiveUnitPrice(book, format) {
  const basePrice =
    format === 'digital' && book.digital_price !== null && book.digital_price !== undefined
      ? Number(book.digital_price)
      : Number(book.price);

  const discountPercent = Number(book.discount_percent || 0);
  const discounted = basePrice * (1 - discountPercent / 100);
  return {
    originalPrice: roundCurrency(basePrice),
    discountPercent,
    finalPrice: roundCurrency(Math.max(0, discounted)),
  };
}

export function computeCartTotals(items, settings = {}, coupon = null) {
  const flatRate = Number(settings.shipping_flat_rate ?? 49);
  const freeThreshold = Number(settings.free_shipping_threshold ?? 499);

  let subtotal = 0;
  let itemDiscountTotal = 0;
  let hasPhysicalItem = false;

  const pricedItems = items.map((item) => {
    const book = item.book || item.books;
    const format = item.format || 'physical';
    const quantity = Number(item.quantity || 1);
    if (format === 'physical') {
      hasPhysicalItem = true;
    }

    const { originalPrice, discountPercent, finalPrice } = computeEffectiveUnitPrice(book, format);
    const lineOriginal = roundCurrency(originalPrice * quantity);
    const lineTotal = roundCurrency(finalPrice * quantity);
    subtotal = roundCurrency(subtotal + lineTotal);
    itemDiscountTotal = roundCurrency(itemDiscountTotal + (lineOriginal - lineTotal));

    return {
      ...item,
      unit_price: finalPrice,
      original_unit_price: originalPrice,
      discount_percent: discountPercent,
      line_total: lineTotal,
    };
  });

  let couponDiscount = 0;
  if (coupon && subtotal >= Number(coupon.min_order_amount || 0)) {
    if (coupon.discount_type === 'percentage') {
      couponDiscount = roundCurrency((subtotal * Number(coupon.discount_value)) / 100);
      if (coupon.max_discount_amount) {
        couponDiscount = Math.min(couponDiscount, Number(coupon.max_discount_amount));
      }
    } else {
      couponDiscount = roundCurrency(Math.min(subtotal, Number(coupon.discount_value)));
    }
  }

  const afterCoupon = roundCurrency(Math.max(0, subtotal - couponDiscount));
  const shippingAmount =
    !hasPhysicalItem || afterCoupon === 0 || afterCoupon >= freeThreshold ? 0 : roundCurrency(flatRate);
  const totalAmount = roundCurrency(afterCoupon + shippingAmount);

  return {
    items: pricedItems,
    subtotal,
    itemDiscountTotal,
    couponDiscount,
    shippingAmount,
    totalAmount,
    hasPhysicalItem,
  };
}
