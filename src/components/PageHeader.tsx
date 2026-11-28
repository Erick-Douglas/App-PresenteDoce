import { ArrowLeft, Menu } from "lucide-react";
export function PageHeader({
  title,
  onBack,
  onMenu,
  backLabel = "Voltar",
}: {
  title: string;
  onBack: () => void;
  onMenu?: () => void;
  backLabel?: string;
}) {
  return (
    <header className="page-toolbar">
      <button
        type="button"
        className="page-toolbar-action"
        aria-label={backLabel}
        onClick={onBack}
      >
        <ArrowLeft size={24} aria-hidden="true" />
      </button>
      <h1 tabIndex={-1}>{title}</h1>
      {onMenu ? (
        <button
          type="button"
          className="page-toolbar-action"
          aria-label="Abrir menu"
          onClick={onMenu}
        >
          <Menu size={24} strokeWidth={1.5} aria-hidden="true" />
        </button>
      ) : (
        <span aria-hidden="true" />
      )}
    </header>
  );
}
