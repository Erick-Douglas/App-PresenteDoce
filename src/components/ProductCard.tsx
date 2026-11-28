import type { ReactNode } from "react";

type Variant = "catalog" | "live" | "detail" | "bag" | "checkout";

export function ProductCard({ variant, children }: { variant: Variant; children: ReactNode }) {
  return <article className="product-card" data-variant={variant}>{children}</article>;
}

export function ProductCardImage({ src, alt = "", lazy = true, transition }: {
  src: string; alt?: string; lazy?: boolean; transition?: string;
}) {
  return <img src={src} alt={alt} loading={lazy ? "lazy" : "eager"} decoding="async" referrerPolicy="no-referrer"
    className="product-card-image" style={transition ? { viewTransitionName: transition } : undefined} />;
}
