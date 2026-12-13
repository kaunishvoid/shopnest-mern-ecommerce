export const PRODUCT_CATEGORIES = [
  'Workspace',
  'Audio & Tech',
  'Home & Living',
  'Kitchen & Coffee',
  'Everyday Carry'
];

export const ORDER_STATUSES = [
  'pending_payment',
  'paid',
  'processing',
  'shipped',
  'delivered',
  'cancelled'
];

export const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded'];

export const USER_ROLES = ['customer', 'admin'];

export const FREE_SHIPPING_THRESHOLD = 1999; // INR
export const STANDARD_SHIPPING_FEE = 149; // INR
export const TAX_RATE = 0; // Prices inclusive of taxes for clean storefront pricing

export function calculateOrderTotals(items) {
  const subtotal = items.reduce((sum, item) => {
    const price = Number(item.price) || 0;
    const qty = Number(item.quantity) || 0;
    return sum + price * qty;
  }, 0);

  const roundedSubtotal = Math.round(subtotal);
  const shippingFee =
    roundedSubtotal === 0 || roundedSubtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : STANDARD_SHIPPING_FEE;
  const tax = Math.round(roundedSubtotal * TAX_RATE);
  const total = roundedSubtotal + shippingFee + tax;

  return {
    subtotal: roundedSubtotal,
    shippingFee,
    tax,
    total,
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD
  };
}
