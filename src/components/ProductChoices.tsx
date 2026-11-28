import { ArrowLeft, ArrowRight } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import {
  selectedSummary,
  selectionLimit,
  type OptionGroup,
  type Selections,
} from "../features/products/options";
import { formatEuros } from "../features/checkout/order";

export function ProductChoices({
  groups,
  selections,
  onChange,
  referenceStep,
  referenceSummary,
  canConfirm,
  onConfirm,
  busy,
}: {
  groups: OptionGroup[];
  selections: Selections;
  onChange: (next: Selections) => void;
  referenceStep?: ReactNode;
  referenceSummary?: string;
  canConfirm?: boolean;
  onConfirm?: () => void;
  busy?: boolean;
}) {
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const count = groups.length + Number(!!referenceStep);
  if (!count) return null;
  const group = groups[step];
  const summary = step >= count;
  const picked = group ? (selections[group.id] ?? []) : [];
  const max = group ? selectionLimit(group, selections) : 0;
  const valid = !group || (picked.length >= group.min && picked.length <= max);
  function options(item: OptionGroup) {
    const chosen = selections[item.id] ?? [];
    const limit = selectionLimit(item, selections);
    return (
      <div className="purchase-option-list">
        {item.options.map((option) => {
          const active = chosen.includes(option.id);
          return (
            <button
              className="ui-choice"
              type="button"
              key={option.id}
              aria-pressed={active}
              disabled={
                !active &&
                (limit === 0 || (limit > 1 && chosen.length >= limit))
              }
              onClick={() => toggle(item, option.id)}
            >
              <span
                className={
                  "choice-indicator " + (limit === 1 ? "is-radio" : "")
                }
                aria-hidden="true"
              >
                {active ? "✓" : ""}
              </span>
              <span className="flex-1 text-left">{option.label}</span>
              <span>
                {option.extraCents
                  ? "+" + formatEuros(option.extraCents / 100)
                  : "Incluído"}
              </span>
            </button>
          );
        })}
      </div>
    );
  }
  if (!onConfirm)
    return (
      <div className="purchase-option-groups">
        {groups.map((item) => (
          <section
            className="purchase-option-group"
            aria-label={item.title}
            key={item.id}
          >
            <h2 className="type-section">{item.title}</h2>
            {options(item)}
          </section>
        ))}
      </div>
    );
  function move(next: number) {
    setStep(next);
    requestAnimationFrame(() =>
      heading.current?.focus({ preventScroll: true }),
    );
  }
  function toggle(item: OptionGroup, id: string) {
    const chosen = selections[item.id] ?? [];
    const limit = selectionLimit(item, selections);
    const next = {
      ...selections,
      [item.id]: chosen.includes(id)
        ? chosen.filter((value) => value !== id)
        : limit === 1
          ? [id]
          : [...chosen, id],
    };
    for (const item of groups) {
      const limit = selectionLimit(item, next);
      if ((next[item.id]?.length ?? 0) > limit)
        next[item.id] = next[item.id].slice(0, limit);
    }
    onChange(next);
  }
  return (
    <div className="purchase-option-groups mvp-steps">
      <section className="purchase-option-group">
        <header>
          <h2 ref={heading} tabIndex={-1} className="type-section">
            {summary
              ? "Basta conferir e confirmar!"
              : group?.title || "Referências"}
          </h2>
          {!summary && (
            <div className="step-navigation">
              <button
                className="ui-icon-action"
                type="button"
                aria-label="Etapa anterior"
                disabled={busy || step === 0}
                onClick={() => move(step - 1)}
              >
                <ArrowLeft size={18} />
              </button>
              <span aria-live="polite">
                {step + 1} de {count}
              </span>
              <button
                className="ui-icon-action"
                type="button"
                aria-label="Avançar para a próxima etapa"
                disabled={busy || !valid}
                onClick={() => move(step + 1)}
              >
                <ArrowRight size={18} />
              </button>
            </div>
          )}
        </header>
        {summary ? (
          <>
            {selectedSummary(groups, selections).map((entry, index) => (
              <p key={index}>
                <strong>{entry.title}</strong> ·{" "}
                {entry.options.map((option) => option.label).join(", ")}
              </p>
            ))}
            {referenceSummary && <p>{referenceSummary}</p>}
            <div className="flex flex-wrap gap-2">
              <button
                className="ui-secondary"
                type="button"
                onClick={() => move(0)}
              >
                Editar
              </button>
              <button
                className="ui-primary"
                type="button"
                disabled={!canConfirm}
                onClick={onConfirm}
              >
                Confirmar
              </button>
            </div>
          </>
        ) : (
          <div className="step-content" key={step}>
            {group ? (
              <>
                <p className="sr-only">
                  {group.min ? "Obrigatório" : "Opcional"} · escolha{" "}
                  {group.min ? group.min + " a " : "até "}
                  {max}
                </p>
                {options(group)}
              </>
            ) : (
              referenceStep
            )}
            <button
              className="ui-primary"
              type="button"
              disabled={busy || !valid}
              onClick={() => move(step + 1)}
            >
              Avançar
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
