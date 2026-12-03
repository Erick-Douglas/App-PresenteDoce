import { AvatarButton } from "../features/account/AccountProvider";
import { Menu } from "lucide-react";
import { BUSINESS_INFO } from "../config/constants";
import { useStore } from "../features/platform/StoreProvider";
import { imageUrl } from "../features/products/catalogApi";
import { TopHeader } from "./TopHeader";

export function Header({
  onOpenMenu,
}: {
  onOpenMenu: () => void;
  showShare?: boolean;
}) {
  const { store } = useStore();
  return (
    <TopHeader
      variant="brand"
      left={<AvatarButton />}
      center={
        <img
          className="top-header-brand"
          src={imageUrl(store.logo_url)}
          alt={BUSINESS_INFO.name}
          width={1176}
          height={521}
        />
      }
      right={
        <button
          type="button"
          aria-label="Abrir menu"
          onClick={onOpenMenu}
          className="store-icon-action masthead-menu"
        >
          <Menu size={24} strokeWidth={1.5} aria-hidden="true" />
        </button>
      }
    />
  );
}
