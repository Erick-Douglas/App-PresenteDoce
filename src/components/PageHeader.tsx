import { ArrowLeft, Menu } from "lucide-react";
import { TopHeader } from "./TopHeader";
export function PageHeader({
  title,
  onBack,
  onMenu,
  backLabel = "Voltar",
}: {
  title?: string;
  onBack: () => void;
  onMenu?: () => void;
  backLabel?: string;
}) {
  return (
    <TopHeader
      className="page-toolbar"
      left={
        <button
          type="button"
          className="page-toolbar-action"
          aria-label={backLabel}
          onClick={onBack}
        >
          <ArrowLeft size={24} aria-hidden="true" />
        </button>
      }
      center={title ? <h1 tabIndex={-1}>{title}</h1> : null}
      right={
        onMenu ? (
          <button
            type="button"
            className="page-toolbar-action"
            aria-label="Abrir menu"
            onClick={onMenu}
          >
            <Menu size={24} strokeWidth={1.5} aria-hidden="true" />
          </button>
        ) : undefined
      }
    />
  );
}
