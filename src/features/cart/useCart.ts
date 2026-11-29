import { settlePurchasedItems, type PurchasedItem } from "./selection";
import React, { useCallback, useEffect, useRef, useState } from "react";
import type { CartItem, OrderReferences, Product } from "../../config/types";
import type { Selections } from "../products/options";
import { activeStoreId } from "../products/storeContext";
import { orderSubtotal } from "../checkout/order";
export type CartOptions = {
  references?: OrderReferences;
  sauce?: string;
  observations?: string;
  quantity?: number;
  massa?: string;
  recheio1?: string;
  recheio2?: string;
  adicionais?: string[];
  tamanho?: string;
  tema?: string;
  mode?: "ready" | "preorder";
  variant?: string;
  selectedFlavors?: string[];
  selections?: Selections;
  basePrice?: number;
};
function itemFrom(product: Product, o: CartOptions): CartItem {
  const options = {
    ...o,
    mode: o.mode ?? product.saleModes?.[0] ?? "preorder",
    adicionais: o.adicionais ?? [],
    selectedFlavors: o.selectedFlavors ?? [],
    selections: o.selections ?? {},
  };
  const normalizedSelections = Object.fromEntries(
    Object.entries(options.selections)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, ids]) => [key, [...ids].sort()]),
  );
  const cartId = JSON.stringify([
    product.id,
    options.mode,
    product.price,
    options.sauce ?? "",
    options.tamanho ?? "",
    options.massa ?? "",
    options.recheio1 ?? "",
    options.recheio2 ?? "",
    [...options.adicionais].sort(),
    options.variant ?? "",
    [...options.selectedFlavors].sort(),
    normalizedSelections,
    options.observations ?? "",
    options.tema ?? "",
    options.references ?? null,
  ]);
  return {
    ...product,
    ...options,
    cartId,
    checkoutSelected: true,
    quantity: o.quantity ?? 1,
    selectedSauce: o.sauce,
    basePrice: o.basePrice ?? product.price,
  };
}
export function useCart() {
  const storageKey = "presente-doce:cart:" + activeStoreId();
  const [cart, setCart] = useState<CartItem[]>(() => {
      try {
        const data = JSON.parse(sessionStorage.getItem(storageKey) || "[]");
        return Array.isArray(data) ? data : [];
      } catch {
        return [];
      }
    }),
    [showSuccessToast, setFeedback] = useState(false);
  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(cart));
    } catch {
      /* Storage may be disabled. */
    }
  }, [cart, storageKey]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const flash = useCallback(() => {
    clearTimeout(timer.current);
    setFeedback(true);
    timer.current = setTimeout(() => setFeedback(false), 1600);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  const addToCart = useCallback(
    (product: Product, options: CartOptions = {}) => {
      const next = itemFrom(product, options);
      setCart((items) => {
        const found = items.find((i) => i.cartId === next.cartId);
        return found
          ? items.map((i) =>
              i === found
                ? {
                    ...i,
                    checkoutSelected: true,
                    quantity: i.quantity + next.quantity,
                  }
                : i,
            )
          : [...items, next];
      });
      flash();
    },
    [flash],
  );
  const updateCartItem = useCallback(
    (oldId: string, product: Product, options: CartOptions = {}) => {
      const next = itemFrom(product, options);
      setCart((items) => {
        const previous = items.find((i) => i.cartId === oldId);
        if (!previous) return items;
        next.checkoutSelected = previous.checkoutSelected !== false;
        const other = items.find(
          (i) => i.cartId !== oldId && i.cartId === next.cartId,
        );
        return other
          ? items
              .filter((i) => i.cartId !== oldId)
              .map((i) =>
                i === other
                  ? {
                      ...i,
                      checkoutSelected:
                        i.checkoutSelected !== false || next.checkoutSelected,
                      quantity: i.quantity + next.quantity,
                    }
                  : i,
              )
          : items.map((i) => (i.cartId === oldId ? next : i));
      });
      flash();
    },
    [flash],
  );
  const updateQuantity = useCallback(
    (id: string, quantity: number) =>
      setCart((items) =>
        quantity <= 0
          ? items.filter((i) => i.cartId !== id)
          : items.map((i) => (i.cartId === id ? { ...i, quantity } : i)),
      ),
    [],
  );
  const removeFromCart = useCallback(
    (id: string) =>
      setCart((items) =>
        items.flatMap((i) =>
          i.cartId !== id
            ? [i]
            : i.quantity > 1
              ? [{ ...i, quantity: i.quantity - 1 }]
              : [],
        ),
      ),
    [],
  );
  const toggleCartItem = useCallback(
    (p: Product, e?: React.MouseEvent) => {
      e?.stopPropagation();
      addToCart(p);
    },
    [addToCart],
  );
  const selectItem = useCallback(
    (id: string, selected: boolean) =>
      setCart((items) =>
        items.map((item) =>
          item.cartId === id ? { ...item, checkoutSelected: selected } : item,
        ),
      ),
    [],
  );
  const selectAll = useCallback(
    (selected: boolean) =>
      setCart((items) =>
        items.map((item) => ({ ...item, checkoutSelected: selected })),
      ),
    [],
  );
  const completePurchase = useCallback(
    (purchased?: PurchasedItem[]) =>
      setCart((items) => settlePurchasedItems(items, purchased)),
    [],
  );
  return {
    selectItem,
    selectAll,
    completePurchase,
    cart,
    cartTotal: orderSubtotal(cart),
    showSuccessToast,
    addToCart,
    updateCartItem,
    updateQuantity,
    removeFromCart,
    toggleCartItem,
    clearCart: useCallback(() => setCart([]), []),
  };
}
