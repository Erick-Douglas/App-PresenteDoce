import { TopHeader } from "./TopHeader";
import { useStore } from "../features/platform/StoreProvider";
import { imageUrl } from "../features/products/catalogApi";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { ArrowLeft, Menu, X } from "lucide-react";

export function StoreDialog({
  title,
  variant,
  onClose,
  onMenu,
  children,
}: {
  title: string;
  variant?: "login";
  onClose: () => void;
  onMenu?: () => void;
  children: ReactNode;
}) {
  const { store } = useStore();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();

    return () => dialog?.close();
  }, []);

  function dismiss() {
    ref.current?.close();
    onClose();
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        dismiss();
      }}
      data-variant={variant}
      className="store-dialog fixed inset-x-0 bottom-0 top-auto m-0 max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-y-contain rounded-t-3xl bg-porcelain text-on-surface shadow-2xl backdrop:bg-black/55 sm:inset-0 sm:m-auto sm:max-w-2xl sm:rounded-3xl"
    >
      {variant === "login" ? (
        <TopHeader
          variant="brand"
          left={
            <button
              type="button"
              onClick={dismiss}
              aria-label="Fechar"
              className="store-icon-action"
            >
              <ArrowLeft size={24} aria-hidden="true" />
            </button>
          }
          center={
            <h2 id={titleId} className="sr-only">
              {title}
            </h2>
          }
          right={
            onMenu ? (
              <button
                type="button"
                className="store-icon-action"
                aria-label="Abrir menu"
                onClick={onMenu}
              >
                <Menu size={24} strokeWidth={1.5} aria-hidden="true" />
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="store-dialog-header sticky top-0 z-10 flex items-center justify-between gap-4 bg-primary px-5 py-2 text-on-primary sm:px-7">
          <h2 id={titleId} className="type-module">
            {title}
          </h2>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Fechar"
            className="store-icon-action"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
      )}
      {variant === "login" && (
        <div className="login-brand">
          <img src={imageUrl(store.logo_url)} alt={store.name} width={220} />
        </div>
      )}
      {variant === "login" && <h2 className="login-page-title">{title}</h2>}
      <div className="store-dialog-body px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 sm:px-7">
        {children}
      </div>
    </dialog>
  );
}
