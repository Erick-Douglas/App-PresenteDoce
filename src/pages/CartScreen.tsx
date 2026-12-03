import { selectedCartItems } from "../features/cart/selection";
import { ReferenceSummary } from "../components/ReferenceSummary";
import { PageHeader } from "../components/PageHeader";
import { selectedSummary } from "../features/products/options";
import { ProductCard, ProductCardImage } from "../components/ProductCard";
import {
  StoreRequestError,
  type CatalogSession,
} from "../features/products/catalogApi";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  MapPin,
  Minus,
  SquarePen,
  Plus,
  ShoppingBag,
  Trash2,
  ContactRound,
  Wallet,
} from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from "react";
import type { CartItem, View } from "../config/types";
import {
  formatEuros,
  orderSubtotal,
  prepareOrder,
} from "../features/checkout/order";
import {
  deliveryAddress,
  storeDraft,
  type CheckoutDraft,
} from "../features/checkout/draft";
import {
  dateProblem,
  earliestSlot,
  slotProblem,
  firstEligibleDate,
  plusDays,
} from "../features/checkout/schedule";
import { checkout, today } from "../features/platform/api";
import { useStore } from "../features/platform/StoreProvider";
import type { OrderPayload } from "../features/platform/types";

type Props = {
  cart: CartItem[];
  draft: CheckoutDraft;
  setDraft: Dispatch<SetStateAction<CheckoutDraft>>;
  onSelectItem: (id: string, selected: boolean) => void;
  onSelectAll: (selected: boolean) => void;
  onUpdateQuantity: (id: string, quantity: number) => void;
  onEditItem: (item: CartItem) => void;
  onNavigate: (view: View) => void;
  onOpenMenu: () => void;
  session: CatalogSession | null;
};
function orderPayload(
  cart: CartItem[],
  draft: CheckoutDraft,
  fulfillment: "pickup" | "delivery",
  date: string,
  address: string,
  key: string,
  preorderOnly: boolean,
): OrderPayload {
  return {
    idempotency_key: key,
    delivery_date: date,
    delivery_time: draft.time,
    fulfillment,
    customer: {
      name: draft.name.trim(),
      phone: draft.phone.trim(),
      email: draft.email.trim(),
      ...(draft.birthDate ? { birth_date: draft.birthDate } : {}),
      address: fulfillment === "delivery" ? address : "",
      ...(fulfillment === "delivery"
        ? {
            delivery_address: {
              street: draft.street.trim(),
              number: draft.door.trim(),
              postal_code: draft.postalCode.trim(),
              city: draft.city.trim(),
              complement: draft.complement.trim(),
            },
          }
        : {}),
    },
    notes:
      "Preferência de pagamento: " +
      draft.payment +
      (draft.payment === "cash" && draft.changeFor
        ? " · Troco para " + draft.changeFor
        : ""),
    items: cart.map((i) => ({
      product_id: i.id,
      variant: i.variant || i.tamanho || "",
      quantity: i.quantity,
      expected_unit_cents: Math.round(i.price * 100),
      mode: preorderOnly ? "preorder" : i.mode || "preorder",
      configuration: Object.fromEntries(
        Object.entries({
          massa: i.massa,
          recheio1: i.recheio1,
          recheio2: i.recheio2,
          tema: i.tema,
          selectedFlavors: i.selectedFlavors,
          ...(i.optionGroups !== undefined
            ? { selections: i.selections ?? {} }
            : {}),
          observations: i.observations,
          references: i.references,
        }).filter(([, v]) => v !== undefined && v !== ""),
      ),
    })),
  };
}

export function CartScreen({
  cart: allCart,
  onSelectItem,
  onSelectAll,
  draft,
  setDraft,
  onUpdateQuantity,
  onEditItem,
  onNavigate,
  onOpenMenu,
  session,
}: Props) {
  const { store, settings, blocks, days, reload } = useStore();
  const cart = selectedCartItems(allCart);
  const selectAllInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (selectAllInput.current)
      selectAllInput.current.indeterminate =
        cart.length > 0 && cart.length < allCart.length;
  }, [cart.length, allCart.length]);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [phase, setPhase] = useState<"bag" | "checkout">(() =>
      draft.intent || draft.receipt ? "checkout" : "bag",
    ),
    [redirecting, setRedirecting] = useState(false);
  useEffect(() => {
    const returned = () => setRedirecting(false);
    window.addEventListener("pageshow", returned);
    return () => window.removeEventListener("pageshow", returned);
  }, []);
  const inFlight = useRef(false);
  const displayedItems = phase === "bag" ? allCart : cart;
  useEffect(() => {
    if (!cart.length && phase === "checkout" && !draft.receipt && !draft.intent)
      setPhase("bag");
  }, [cart.length, phase, draft.receipt, draft.intent]);
  const currentCartKey = JSON.stringify(
    cart.map((i) => [
      i.cartId,
      i.quantity,
      i.price,
      i.selections ?? {},
      i.variant || i.tamanho || "",
      i.massa || "",
      i.recheio1 || "",
      i.recheio2 || "",
      i.observations || "",
      i.references ?? null,
    ]),
  );
  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => {
      const heading = document.querySelector<HTMLElement>(".page-toolbar h1");
      heading?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [phase]);
  const currentDay = today(store.timezone);
  const hasReady =
    settings.preorder_only === false && cart.some((i) => i.mode === "ready");
  const notice = 0;
  const earliest = earliestSlot(store.timezone, notice);
  const minimum = earliest.date,
    units = cart.reduce(
      (n, i) =>
        n +
        (hasReady && i.mode === "ready"
          ? 0
          : i.quantity * (i.capacityUnits ?? 1)),
      0,
    );
  const initialDate = firstEligibleDate(
    minimum,
    hasReady,
    currentDay,
    blocks,
    days,
    units,
  );
  const date = draft.date || initialDate,
    fulfillment = settings.delivery_enabled ? draft.fulfillment : "pickup";
  const time = draft.time || (date === earliest.date ? earliest.time : "12:00");
  const address = deliveryAddress(draft);
  const currentSignature = JSON.stringify({
    ...orderPayload(
      cart,
      { ...draft, time },
      fulfillment,
      date,
      address,
      "",
      settings.preorder_only !== false,
    ),
    idempotency_key: "",
  });
  const receiptMatches =
    !!draft.receipt &&
    (draft.submittedCartKey
      ? draft.submittedCartKey === currentCartKey
      : draft.submittedSignature === currentSignature);
  const sent = receiptMatches ? draft.receipt : undefined;
  useEffect(() => {
    if (draft.receipt && !receiptMatches) {
      setDraft((value) => ({
        ...value,
        receipt: undefined,
        submittedSignature: undefined,
        submittedCartKey: undefined,
        submittedItems: undefined,
      }));
      setPhase("bag");
    }
  }, [draft.receipt, receiptMatches, setDraft]);
  const dateError =
    draft.intent?.uncertain || draft.submittedSignature === currentSignature
      ? ""
      : slotProblem(date, time, store.timezone, notice) ||
        dateProblem(date, minimum, hasReady, currentDay, blocks, days, units);
  const subtotal = orderSubtotal(cart);
  const includesDelivery = fulfillment === "delivery";
  const fee = includesDelivery ? settings.delivery_fee_cents : 0;
  // Preserve the selected eligible day when navigating to an item and back.
  useEffect(() => {
    if (!draft.date && initialDate)
      setDraft((d) => ({
        ...d,
        date: initialDate,
        time:
          d.time || (initialDate === earliest.date ? earliest.time : "12:00"),
      }));
  }, [draft.date, initialDate, setDraft]);
  const update = <K extends keyof CheckoutDraft>(
    name: K,
    value: CheckoutDraft[K],
  ) => {
    setDraft((d) => ({ ...d, [name]: value, receipt: undefined }));
    setError("");
  };
  const input = (
    name:
      | "name"
      | "phone"
      | "email"
      | "birthDate"
      | "street"
      | "door"
      | "postalCode"
      | "city"
      | "complement"
      | "changeFor",
    label: string,
    props: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <label className="module-field">
      <span>{label}</span>
      <input
        name={name}
        className="ui-field"
        value={draft[name]}
        onChange={(e) => update(name, e.target.value)}
        {...props}
      />
    </label>
  );
  function validateForm() {
    if (dateError) throw Error(dateError);
    if (
      fulfillment === "delivery" &&
      ![draft.street, draft.door, draft.postalCode, draft.city].every((v) =>
        v.trim(),
      )
    )
      throw Error("Complete a morada de entrega.");
    prepareOrder(cart, { ...draft, time, fulfillment, date, address });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    if (sent) {
      try {
        goToWhatsApp(sent.whatsapp_url);
      } catch (cause) {
        setError(
          cause instanceof Error
            ? cause.message
            : "Não foi possível abrir o WhatsApp.",
        );
      }
      return;
    }
    setError("");
    try {
      validateForm();
      if (draft.intent?.uncertain && draft.intent.owner === "guest")
        void finalize(null);
      else if (session) void finalize(session);
      else void finalize(null);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Confira os dados do pedido.",
      );
    }
  }

  async function finalize(account: CatalogSession | null, profile = draft) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    const owner = account ? "account:" + (account.email || "") : "guest";
    let sentAttempt = false;
    try {
      const payload = orderPayload(
        cart,
        {
          ...profile,
          email: account ? account.email || profile.email : "",
          birthDate: account ? profile.birthDate : "",
          time,
        },
        fulfillment,
        date,
        address,
        "",
        settings.preorder_only !== false,
      );
      const signature = JSON.stringify(payload);
      if (
        profile.intent?.uncertain &&
        (profile.intent.signature !== signature ||
          profile.intent.owner !== owner)
      )
        throw new Error(
          "Há um pedido que aguarda confirmação. Retome os mesmos dados e a mesma conta para recuperar a referência.",
        );
      const key =
        profile.intent?.signature === signature &&
        profile.intent.owner === owner
          ? profile.intent.key
          : crypto.randomUUID();
      payload.idempotency_key = key;
      const attempt = {
        ...profile,
        intent: { signature, key, owner, uncertain: true },
      };
      storeDraft(attempt);
      setDraft(attempt);
      sentAttempt = true;
      const saved = await checkout(payload, account?.token);
      const complete = {
        ...profile,
        submittedSignature: currentSignature,
        submittedCartKey: currentCartKey,
        submittedItems: cart.map((item) => ({
          cartId: item.cartId,
          quantity: item.quantity,
        })),
        intent: undefined,
        receipt: saved,
      };
      storeDraft(complete);
      setDraft(complete);
      goToWhatsApp(saved.whatsapp_url);
      void reload().catch(() => {});
    } catch (cause) {
      if (
        sentAttempt &&
        cause instanceof StoreRequestError &&
        cause.status >= 400 &&
        cause.status < 500 &&
        cause.status !== 401
      ) {
        setDraft((value) => ({ ...value, intent: undefined }));
      }
      setError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível registar o pedido.",
      );
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function goToWhatsApp(value: string) {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      url.hostname !== "wa.me" ||
      url.username ||
      url.password ||
      url.port ||
      !/^\/[0-9]+$/.test(url.pathname) ||
      !url.searchParams.has("text")
    )
      throw Error(
        "Não foi possível preparar o WhatsApp. Tente finalizar novamente.",
      );
    setRedirecting(true);
    window.location.assign(url.href);
  }
  return (
    <>
      <PageHeader
        title={phase === "bag" ? "Carrinho" : "Finalizar pedido"}
        backLabel={phase === "bag" ? "Voltar ao catálogo" : "Voltar à sacola"}
        onBack={() => (phase === "bag" ? onNavigate("home") : setPhase("bag"))}
        onMenu={onOpenMenu}
      />
      <section className="page-width checkout-page" data-phase={phase}>
        {!allCart.length ? (
          <div className="module-panel">
            <ShoppingBag size={24} />
            <h2 className="type-section">O carrinho está vazio.</h2>
            <p className="text-sm text-muted">
              Escolha algo especial na nossa vitrine.
            </p>
            <div className="form-actions">
              <button
                type="button"
                className="ui-primary"
                onClick={() => onNavigate("home")}
              >
                Ver catálogo
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} aria-busy={busy} className="checkout-layout">
            <fieldset
              disabled={busy || !!sent || !!draft.intent?.uncertain}
              className="checkout-fields"
            >
              <section className="checkout-card">
                <h2 className="checkout-title checkout-products-title">
                  <span className="checkout-title-icon">
                    <ShoppingBag size={20} aria-hidden="true" />
                  </span>
                  <span>Os seus produtos</span>
                  <span className="checkout-item-count">
                    {displayedItems.reduce((n, i) => n + i.quantity, 0)}{" "}
                    {displayedItems.reduce((n, i) => n + i.quantity, 0) === 1
                      ? "item"
                      : "itens"}
                  </span>
                </h2>
                {phase === "bag" && (
                  <label className="bag-select-all">
                    <input
                      ref={selectAllInput}
                      type="checkbox"
                      checked={cart.length === allCart.length}
                      onChange={(event) =>
                        onSelectAll(event.currentTarget.checked)
                      }
                    />
                    Selecionar todos
                    <span>
                      {cart.length} de {allCart.length}
                    </span>
                  </label>
                )}
                <ul className="checkout-items">
                  {displayedItems.map((item, index) => (
                    <li
                      key={item.cartId}
                      aria-label={"Item " + (index + 1) + " · " + item.name}
                    >
                      <ProductCard
                        variant={phase === "bag" ? "bag" : "checkout"}
                      >
                        {item.image && (
                          <span className="checkout-thumb">
                            <ProductCardImage src={item.image} />
                          </span>
                        )}
                        <div className="checkout-item-info">
                          <div className="checkout-item-heading">
                            {phase === "bag" && (
                              <input
                                type="checkbox"
                                aria-label={
                                  "Selecionar item " +
                                  (index + 1) +
                                  " · " +
                                  item.name
                                }
                                checked={item.checkoutSelected !== false}
                                onChange={(event) =>
                                  onSelectItem(
                                    item.cartId,
                                    event.currentTarget.checked,
                                  )
                                }
                              />
                            )}
                            <h3 className="type-item">{item.name}</h3>
                          </div>
                          <p className="checkout-line-total">
                            {formatEuros(orderSubtotal([item]))}
                          </p>
                          <p className="checkout-item-options">
                            {[
                              item.variant || item.tamanho,
                              item.massa,
                              item.recheio1,
                              item.recheio2 !== item.recheio1
                                ? item.recheio2
                                : "",
                              item.selectedFlavors?.join(", "),
                              item.tema,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                          {phase === "bag" ? (
                            <p className="checkout-item-options">
                              {selectedSummary(
                                item.optionGroups ?? [],
                                item.selections ?? {},
                              )
                                .flatMap((g) => g.options.map((o) => o.label))
                                .join(" · ")}
                            </p>
                          ) : (
                            selectedSummary(
                              item.optionGroups ?? [],
                              item.selections ?? {},
                            ).map((g) => (
                              <p
                                className="checkout-item-options"
                                key={g.title}
                              >
                                {g.title}:{" "}
                                {g.options.map((o) => o.label).join(", ")}
                              </p>
                            ))
                          )}
                          {item.references && (
                            <ReferenceSummary value={item.references} />
                          )}
                        </div>
                        <div className="checkout-item-actions">
                          {phase === "bag" ? (
                            <>
                              <div className="checkout-line-tools">
                                <button
                                  type="button"
                                  className="ui-icon-action"
                                  aria-label={"Editar " + item.name}
                                  onClick={() => onEditItem(item)}
                                >
                                  <SquarePen size={22} />
                                </button>
                                <button
                                  type="button"
                                  className="ui-icon-action"
                                  data-destructive="true"
                                  aria-label={"Remover " + item.name}
                                  onClick={() =>
                                    onUpdateQuantity(item.cartId, 0)
                                  }
                                >
                                  <Trash2 size={22} />
                                </button>
                              </div>
                              <div
                                className="quantity-control"
                                role="group"
                                aria-label={"Quantidade de " + item.name}
                              >
                                <button
                                  type="button"
                                  aria-label={"Diminuir " + item.name}
                                  className="ui-icon-action"
                                  onClick={() =>
                                    onUpdateQuantity(
                                      item.cartId,
                                      item.quantity - 1,
                                    )
                                  }
                                >
                                  <Minus size={14} />
                                </button>
                                <span>{item.quantity}</span>
                                <button
                                  type="button"
                                  aria-label={"Aumentar " + item.name}
                                  className="ui-icon-action"
                                  onClick={() =>
                                    onUpdateQuantity(
                                      item.cartId,
                                      item.quantity + 1,
                                    )
                                  }
                                >
                                  <Plus size={14} />
                                </button>
                              </div>
                            </>
                          ) : (
                            <span className="checkout-review-quantity">
                              {item.quantity}x
                            </span>
                          )}
                        </div>
                      </ProductCard>
                    </li>
                  ))}
                </ul>
                <div className="checkout-products-subtotal">
                  <span>Subtotal dos produtos</span>
                  <strong>{formatEuros(subtotal)}</strong>
                </div>
              </section>
              {phase === "checkout" && !sent && (
                <>
                  <section className="checkout-card fulfillment-card">
                    <h2 className="checkout-title">Entrega ou recolha</h2>
                    <div
                      className="checkout-methods"
                      role="group"
                      aria-label="Como quer receber?"
                    >
                      <label data-selected={fulfillment === "pickup"}>
                        <input
                          type="radio"
                          name="fulfillment"
                          value="pickup"
                          checked={fulfillment === "pickup"}
                          onChange={() => update("fulfillment", "pickup")}
                        />
                        <MapPin size={19} />
                        <span>Recolha</span>
                      </label>
                      {settings.delivery_enabled && (
                        <label data-selected={fulfillment === "delivery"}>
                          <input
                            type="radio"
                            name="fulfillment"
                            value="delivery"
                            checked={fulfillment === "delivery"}
                            onChange={() => update("fulfillment", "delivery")}
                          />
                          <ShoppingBag size={19} />
                          <span>Entrega</span>
                        </label>
                      )}
                    </div>
                    {fulfillment === "pickup" ? (
                      <div className="pickup-address">
                        <span>Local de recolha</span>
                        <address>
                          {settings.address ||
                            "Confirme o local de recolha com a confeitaria."}
                        </address>
                      </div>
                    ) : (
                      <div className="module-form-grid mt-4">
                        {input("street", "Rua ou avenida", {
                          required: true,
                          maxLength: 180,
                          autoComplete: "address-line1",
                        })}
                        {input("door", "Número, andar ou porta", {
                          required: true,
                          maxLength: 50,
                          autoComplete: "address-line2",
                        })}
                        {input("postalCode", "Código postal", {
                          required: true,
                          maxLength: 20,
                          autoComplete: "postal-code",
                          placeholder: "0000-000",
                        })}
                        {input("city", "Localidade", {
                          required: true,
                          maxLength: 80,
                          autoComplete: "address-level2",
                        })}
                        {input(
                          "complement",
                          "Referência para a entrega (opcional)",
                          { maxLength: 100 },
                        )}
                      </div>
                    )}
                  </section>
                  <section className="checkout-card schedule-card">
                    <h2 className="checkout-title">
                      {fulfillment === "pickup"
                        ? "Quando quer recolher?"
                        : "Quando quer receber?"}
                    </h2>
                    <div className="checkout-schedule-fields">
                      <label className="module-field">
                        Data pretendida
                        <input
                          name="date"
                          type="date"
                          required
                          min={minimum}
                          max={hasReady ? currentDay : undefined}
                          value={date}
                          onChange={(e) => update("date", e.target.value)}
                          className="ui-field"
                          aria-invalid={!!dateError}
                        />
                      </label>
                      <label className="module-field">
                        Horário pretendido
                        <input
                          name="time"
                          type="time"
                          required
                          step={60}
                          min={
                            date === earliest.date ? earliest.time : undefined
                          }
                          value={time}
                          onChange={(e) => update("time", e.target.value)}
                          className="ui-field"
                        />
                      </label>
                    </div>
                    {dateError && (
                      <p role="alert" className="module-error">
                        {dateError}
                      </p>
                    )}
                  </section>
                  <section className="checkout-card">
                    <h2 className="checkout-title">Os seus dados</h2>
                    <div className="module-form-grid">
                      {input("name", "Nome", {
                        required: true,
                        maxLength: 100,
                        autoComplete: "name",
                      })}
                      {input("phone", "WhatsApp", {
                        required: true,
                        type: "tel",
                        maxLength: 30,
                        autoComplete: "tel",
                      })}
                    </div>
                  </section>
                  <section className="checkout-card payment-card">
                    <h2 className="checkout-title">Forma de pagamento</h2>
                    <div
                      className="checkout-methods payment-methods"
                      role="group"
                      aria-label="Forma de pagamento"
                    >
                      {(
                        [
                          ["mbway", "MB WAY"],
                          ["wise", "Wise"],
                          ["cash", "Dinheiro"],
                        ] as const
                      ).map(([value, label]) => (
                        <label
                          key={value}
                          data-selected={draft.payment === value}
                        >
                          <input
                            type="radio"
                            name="payment"
                            value={value}
                            checked={draft.payment === value}
                            onChange={() => update("payment", value)}
                          />
                          <span>{label}</span>
                        </label>
                      ))}
                    </div>
                    {draft.payment === "cash" &&
                      input("changeFor", "Troco para (opcional)", {
                        inputMode: "decimal",
                        maxLength: 12,
                      })}
                  </section>
                </>
              )}
            </fieldset>
            <aside className="checkout-summary">
              {phase === "bag" && (
                <footer className="bag-total-bar">
                  <div>
                    <span>Subtotal selecionado</span>
                    <strong>{formatEuros(subtotal)}</strong>
                  </div>
                  <button
                    type="button"
                    className="ui-primary"
                    disabled={!cart.length || busy}
                    onClick={() => setPhase("checkout")}
                  >
                    Finalizar compra
                  </button>
                  {!cart.length && (
                    <p role="status" className="bag-selection-hint">
                      Selecione pelo menos um produto.
                    </p>
                  )}
                </footer>
              )}
              {phase === "checkout" && (
                <section className="checkout-card">
                  <h2 className="checkout-title">Resumo da encomenda</h2>
                  <dl className="checkout-totals">
                    <div>
                      <dt>Subtotal dos produtos</dt>
                      <dd>{formatEuros(subtotal)}</dd>
                    </div>
                    <div>
                      <dt>
                        {includesDelivery ? "Taxa de entrega" : "Recolha"}
                      </dt>
                      <dd>
                        {fee === null
                          ? "A combinar"
                          : fee === 0
                            ? "Sem custo"
                            : formatEuros(fee / 100)}
                      </dd>
                    </div>
                    <div className="checkout-total">
                      <dt>{fee === null ? "Subtotal" : "Total"}</dt>
                      <dd>{formatEuros(subtotal + (fee || 0) / 100)}</dd>
                    </div>
                  </dl>
                  {fee === null && (
                    <p className="text-xs text-muted">
                      Taxa de entrega e total final a confirmar no WhatsApp.
                    </p>
                  )}
                  {
                    <button
                      className="ui-primary checkout-finalize-button"
                      type="submit"
                      disabled={busy}
                    >
                      {busy
                        ? "A registar pedido…"
                        : draft.intent?.uncertain
                          ? "Recuperar referência"
                          : "Finalizar pedido"}
                    </button>
                  }
                  {draft.intent?.uncertain && !busy && (
                    <p className="text-sm text-muted">
                      A confirmação da gravação ficou pendente. Use Recuperar
                      referência para repetir a mesma tentativa.
                    </p>
                  )}
                  {error && (
                    <p role="alert" className="module-error">
                      {error}
                    </p>
                  )}
                  {sent && (
                    <p role="status" className="checkout-handoff-status">
                      Pedido #{sent.order.reference} registado.
                      {redirecting ? " A encaminhar para o WhatsApp…" : ""}
                    </p>
                  )}
                </section>
              )}
            </aside>
          </form>
        )}
      </section>
    </>
  );
}
