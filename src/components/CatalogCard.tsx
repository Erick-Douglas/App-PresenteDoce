import { flushSync as openProductImmediately } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { hasPurchaseOptions } from "../features/products/options";
import type { Product } from "../config/types";
import { currencySymbol } from "../features/checkout/order";
import { LiveProductStock } from "../features/platform/LiveEditing";
import { useStore } from "../features/platform/StoreProvider";
import { formatCatalogPrice } from "../features/products/catalogFields";
import { ProductCard, ProductCardImage } from "./ProductCard";
import { ProductEditButton } from "./ProductEditButton";

interface CatalogCardProps {
  product: Product;
  inCart: boolean;
  onOpen: (product: Product) => void;
  onCart: (product: Product) => void;
  onEdit?: (id: string) => void;
}

export function CatalogCard({
  product,
  inCart,
  onOpen,
  onCart,
  onEdit,
}: CatalogCardProps) {
  const { stock } = useStore();
  const [added, setAdded] = useState(false);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  useEffect(() => () => clearTimeout(feedbackTimer.current), []);
  function buy() {
    onCart(product);
    if (needsOptions) return;
    clearTimeout(feedbackTimer.current);
    setAdded(true);
    feedbackTimer.current = setTimeout(() => setAdded(false), 1100);
  }
  const ready = false;
  const available = stock
    .filter((s) => s.product_id === product.id)
    .reduce((sum, s) => sum + s.available, 0);
  const needsOptions = hasPurchaseOptions(product);
  const CartIcon = Plus;
  const cartAction = needsOptions ? "Personalizar " : "Adicionar ao carrinho ";

  return (
    <ProductCard variant={onEdit ? "live" : "catalog"}>
      <ProductEditButton product={product} onEdit={onEdit} overlay />
      <h3 className="type-label">
        <button
          type="button"
          data-card-id={product.id}
          onClick={(event) => {
            const image = event.currentTarget.querySelector("img");
            if (!image || !document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
              onOpen(product);
              return;
            }
            image.style.viewTransitionName = "product-feature";
            const transition = document.startViewTransition(() => {
              image.style.viewTransitionName = "";
              // Flush the route before the browser reads the after snapshot.
              openProductImmediately(() => onOpen(product));
            });
            void transition.finished.catch(() => { image.style.viewTransitionName = ""; });
          }}
          className="block w-full break-words text-left hover:text-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
        >
          <span className="block aspect-[4/3] relative w-full overflow-hidden bg-muted-fill">
            <ProductCardImage src={product.image} />
            {onEdit && <span className="product-publication" data-published={product.published !== false}>{product.published === false ? "Rascunho" : "Publicado"}</span>}
          </span>
          <span className="block px-2 pt-2 sm:px-4">{product.name}</span>
        </button>
      </h3>
      <div className="flex-1 px-2 sm:px-4">
        {ready && (
          <p
            className="availability-tag mt-2"
            data-status={available > 0 ? "ready" : "empty"}
          >
            {available > 0
              ? "Pronta entrega · " + available + " un."
              : "Pronta entrega esgotada"}
          </p>
        )}
        <p className="mt-1 line-clamp-2 text-xs text-muted">
          {product.category}
        </p>
      </div>
      <div className="flex min-h-13 items-center justify-between gap-1 px-2 sm:px-4">
        <span className="type-price leading-tight text-on-surface">
          {product.configuravel && (
            <span className="block text-xs font-normal text-muted">
              A partir de
            </span>
          )}
          <span className="whitespace-nowrap text-base">
            {currencySymbol}
            {formatCatalogPrice(product.price)}
          </span>
        </span>
        <button
          type="button"
          onClick={buy}
          disabled={product.published === false}
          aria-label={cartAction + product.name}
          className="product-buy"
          data-active={inCart}
          data-added={added}
        >
          <span className="product-add-feedback" aria-hidden="true">
            {added ? "+1" : ""}
          </span>
          <CartIcon size={15} strokeWidth={1.7} aria-hidden="true" />
          <span className="sr-only">
            {needsOptions ? "Escolher" : "Adicionar"}
          </span>
        </button>
      </div>
      {onEdit && (
        <div className="catalog-live-row border-t border-muted-fill px-2 sm:px-4">
          <LiveProductStock product={product} />
        </div>
      )}
    </ProductCard>
  );
}
