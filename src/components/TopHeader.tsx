import type { ReactNode } from "react";

// One geometry for every page. Slots preserve each screen's content and actions.
export function TopHeader({
  left,
  center,
  right,
  variant = "page",
  className = "",
}: {
  left: ReactNode;
  center: ReactNode;
  right?: ReactNode;
  variant?: "page" | "brand";
  className?: string;
}) {
  return (
    <header
      className={"app-top-header " + className}
      data-top-header
      data-variant={variant}
    >
      <div className="top-header-start">{left}</div>
      <div className="top-header-center">{center}</div>
      <div className="top-header-end">{right}</div>
    </header>
  );
}
