import { AvatarButton } from "../features/account/AccountProvider";
import { Menu, ShoppingBag } from "lucide-react";
import { BUSINESS_INFO } from "../config/constants";
import { useStore } from "../features/platform/StoreProvider";
import { imageUrl } from "../features/products/catalogApi";

interface HeaderProps {
  onOpenMenu: () => void;
  showShare?: boolean;
  cartCount?: number;
  added?: boolean;
  onCart?: () => void;
}

export function Header({ onOpenMenu, showShare = true, cartCount = 0, added = false, onCart }: HeaderProps) {
  const { store } = useStore();
  return (
    <header className="relative text-on-strong">
      <div
        className={
          "page-width grid grid-cols-[2.75rem_1fr_auto] items-center " +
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
        <div className="flex items-center gap-2">
        {onCart && <button type="button" className="store-icon-action masthead-bag" data-added={added} onClick={onCart}
          aria-label={"Abrir sacola, " + cartCount + " itens"}><ShoppingBag size={20} />{cartCount > 0 && <span>{cartCount}</span>}</button>}
        <button
          type="button"
          aria-label="Abrir menu"
          onClick={onOpenMenu}
          className="store-icon-action masthead-menu"
        >
          <Menu size={21} strokeWidth={1.6} aria-hidden="true" />
        </button>
        </div>
        <span role="status" className="sr-only">{added ? "Item adicionado à sacola" : ""}</span>
      </div>
    </header>
  );
}
