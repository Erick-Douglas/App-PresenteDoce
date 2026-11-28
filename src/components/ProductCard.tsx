import type { ReactNode } from "react";

export function ProductCard({ variant, className = "", children }: {
  variant: "storefront" | "live" | "detail" | "bag" | "checkout";
  className?: string;
  children: ReactNode;
}) {
  return <article className={"store-product " + className} data-surface={variant}>{children}</article>;
}

export function ProductPhoto({ src, alt = "", className = "", eager = false }: {
  src: string;
  alt?: string;
  className?: string;
  eager?: boolean;
}) {
  return <img className={"store-product-photo " + className} src={src} alt={alt}
    loading={eager ? "eager" : "lazy"} decoding="async" referrerPolicy="no-referrer" />;
}
