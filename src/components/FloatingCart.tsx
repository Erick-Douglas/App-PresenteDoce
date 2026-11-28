import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ShoppingBag } from "lucide-react";
import type { View, CartItem } from "../config/types";
import { formatEuros } from "../features/checkout/order";
export function FloatingCart({
  cart,
  cartTotal,
  onNavigate,
  isVisible,
  added = false,
}: {
  cart: CartItem[];
  cartTotal: number;
  onNavigate: (view: View) => void;
  isVisible: boolean;
  added?: boolean;
}) {
  const reduced = useReducedMotion();
  const quantity = cart.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <AnimatePresence>
      {quantity > 0 && isVisible && (
        <motion.div
          className="floating-cart"
          initial={reduced ? false : { y: 16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 16, opacity: 0 }}
        >
          <motion.button
            className="cart-summary"
            type="button"
            aria-label={
              "Ver carrinho, " + quantity + " itens, " + formatEuros(cartTotal)
            }
            onClick={() => onNavigate("cart")}
            animate={added && !reduced ? { scale: [1, 1.12, 1] } : { scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            <ShoppingBag size={22} strokeWidth={1.6} aria-hidden="true" />
            <span className="cart-compact-copy">
              <span>Ver carrinho</span>
              <strong>{formatEuros(cartTotal)}</strong>
            </span>
            <span className="cart-quantity" aria-hidden="true">
              {quantity}
            </span>
            <span className="sr-only" role="status">
              {added ? "Item adicionado à sacola" : ""}
            </span>
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
