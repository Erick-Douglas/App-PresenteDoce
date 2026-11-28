import { AvatarButton } from "../features/account/AccountProvider";
import { Menu, ShoppingBag } from "lucide-react";
import { BUSINESS_INFO } from "../config/constants";
import { useStore } from "../features/platform/StoreProvider";
import { imageUrl } from "../features/products/catalogApi";

interface HeaderProps {
  onOpenMenu: () => void;
  showShare?: boolean;
  onCart?: () => void;
  cartCount?: number;
  added?: boolean;
}

export function Header({ onOpenMenu, showShare = true, onCart, cartCount = 0, added = false }: HeaderProps) {
  const { store } = useStore();
  return (
    <header className="relative text-on-strong">
      <div
        className={
          "page-width grid grid-cols-[2.75rem_1fr_auto] items-center masthead-row " +
          (showShare ? "min-h-24 pt-3 sm:min-h-28" : "min-h-18")
        }
      >
        <AvatarButton />
        <img
          src={imageUrl(store.logo_url)}
          alt={BUSINESS_INFO.name}
          width={1176}
          height={521}
          className={"mx-auto h-auto " + (showShare ? "w-36 sm:w-40" : "w-28")}
        />
        <div className="flex items-center gap-1">
        {onCart && <button type="button" className="store-icon-action masthead-cart" aria-label={"Abrir sacola, " + cartCount + " itens"} data-added={added} onClick={onCart}>
          <ShoppingBag size={19} />{cartCount > 0 && <span>{cartCount}</span>}
        </button>}
        <button
          type="button"
          aria-label="Abrir menu"
          onClick={onOpenMenu}
          className="store-icon-action masthead-menu"
        >
          <Menu size={21} strokeWidth={1.6} aria-hidden="true" />
        </button>
        </div>
        <span className="sr-only" role="status">{added ? "Item adicionado à sacola" : ""}</span>
      </div>
    </header>
  );
}
