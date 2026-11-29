import type { CartItem } from "../../config/types";

export type PurchasedItem = { cartId: string; quantity: number };
export const selectedCartItems = (items: CartItem[]) =>
  items.filter((item) => item.checkoutSelected !== false);

// Only clear the exact quantities committed by this checkout, keeping the rest of the basket.
export function settlePurchasedItems(
  items: CartItem[],
  purchased?: PurchasedItem[],
) {
  if (!purchased) return []; // Receipts from the previous all-basket checkout.
  const quantities = new Map(
    purchased.map((item) => [item.cartId, item.quantity]),
  );
  return items.flatMap((item) => {
    const quantity = item.quantity - (quantities.get(item.cartId) ?? 0);
    return quantity > 0 ? [{ ...item, quantity }] : [];
  });
}
