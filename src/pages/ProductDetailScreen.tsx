import { ProductCard, ProductPhoto } from "../components/ProductCard";
import { ReferenceStep } from "../components/ReferenceStep";
import type { OrderReferences } from "../config/types";
import { ProductChoices } from "../components/ProductChoices";
import {
  optionsExtra,
  selectionProblem,
  type Selections,
} from "../features/products/options";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  Heart,
  Menu,
  Star,
  Minus,
  Plus,
  ShoppingCart,
} from "lucide-react";
import React, { useMemo, useState } from "react";
import { ProductEditButton } from "../components/ProductEditButton";
import { THEMED_CAKE_SIZES } from "../config/constants";
import { CartItem, Product, View } from "../config/types";
import { formatEuros } from "../features/checkout/order";
import {
  options as cakeOptions,
  stockFor,
  useStore,
} from "../features/platform/StoreProvider";
import { imageUrl } from "../features/products/catalogApi";
import { productOrderMode } from "../features/products/catalogFields";

interface ProductDetailScreenProps {
  product: Product;
  cart: CartItem[];
  onAddToCart: (
    product: Product,
    options: {
      references?: OrderReferences;
      sauce?: string;
      observations?: string;
      quantity?: number;
      massa?: string;
      recheio1?: string;
      recheio2?: string;
      adicionais?: string[];
      tamanho?: string;
      tema?: string;
      mode?: "ready" | "preorder";
      variant?: string;
      selectedFlavors?: string[];
      selections?: Selections;
      basePrice?: number;
    },
  ) => void;
  onUpdateCartItem?: (
    oldCartId: string,
    product: Product,
    options: {
      references?: OrderReferences;
      sauce?: string;
      observations?: string;
      quantity?: number;
      massa?: string;
      recheio1?: string;
      recheio2?: string;
      adicionais?: string[];
      tamanho?: string;
      tema?: string;
      mode?: "ready" | "preorder";
      variant?: string;
      selectedFlavors?: string[];
      selections?: Selections;
      basePrice?: number;
    },
  ) => void;
  editingItem?: CartItem | null;
  onStartAnother?: () => void;
  onToggleFavorite: (id: string, e?: React.MouseEvent) => void;
  favorites: string[];
  onNavigate: (view: View) => void;
  onBack: () => void;
  onOpenMenu: () => void;
  categoryId?: string;
  onEditProduct?: (id: string) => void;
}

// ── Badge "Obrigatório" ───────────────────────────────────────────────────────
function RequiredBadge({ done }: { done: boolean }) {
  return (
    <span
      className={`flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded transition-colors ${done ? "bg-emerald-50 text-emerald-900" : "bg-muted-fill text-muted"}`}
    >
      {done && <Check size={10} strokeWidth={3} />}
      Obrigatório
    </span>
  );
}

// ── Linha de opção com radio ──────────────────────────────────────────────────
function RadioRow({
  label,
  priceLabel,
  selected,
  onClick,
}: {
  label: string;
  priceLabel?: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className="ui-choice"
    >
      <div
        className={`w-[22px] h-[22px] rounded-full border flex items-center justify-center shrink-0 transition-all duration-300 ${selected ? "border-primary shadow-[0_0_0_4px_rgba(128,0,0,0.1)]" : "border-black/20"}`}
      >
        {selected && (
          <div className="w-[12px] h-[12px] rounded-full bg-primary" />
        )}
      </div>
      <span className="flex-1 text-sm text-on-surface leading-snug">
        {label}
      </span>
      {priceLabel && (
        <span className="font-bold text-sm text-primary shrink-0">
          {priceLabel}
        </span>
      )}
    </button>
  );
}

// ── Linha de opção com checkbox (multi-select) ────────────────────────────────
function CheckRow({
  label,
  priceLabel,
  selected,
  onClick,
}: {
  label: string;
  priceLabel?: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className="ui-choice"
    >
      <div
        className={`w-[22px] h-[22px] rounded-full border flex items-center justify-center shrink-0 transition-all duration-300 ${selected ? "border-primary bg-primary shadow-[0_0_0_4px_rgba(128,0,0,0.1)]" : "border-black/20"}`}
      >
        {selected && (
          <Check size={12} strokeWidth={3} className="text-on-strong" />
        )}
      </div>
      <span className="flex-1 text-sm text-on-surface leading-snug">
        {label}
      </span>
      {priceLabel && (
        <span className="font-bold text-sm text-primary shrink-0">
          {priceLabel}
        </span>
      )}
    </button>
  );
}

// ── Seção com título e badge ──────────────────────────────────────────────────
function Section({
  title,
  done,
  optional,
  hint,
  children,
}: {
  title: string;
  done?: boolean;
  optional?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-surface">
      <div className="px-6 pt-5 pb-1 flex justify-between items-center gap-3">
        <h2 className="type-section text-on-surface">{title}</h2>
        {!optional && <RequiredBadge done={!!done} />}
        {optional && (
          <span className="text-xs font-bold text-muted px-2.5 py-1 border border-black/10 rounded">
            Opcional
          </span>
        )}
      </div>
      {hint && <p className="px-6 pb-1 text-xs text-muted">{hint}</p>}
      <div className="px-6 pb-2">{children}</div>
    </div>
  );
}

// ── Componente principal ──────────────────────────────────────────────────────
export const ProductDetailScreen: React.FC<ProductDetailScreenProps> = ({
  product,
  cart,
  onAddToCart,
  onUpdateCartItem,
  editingItem,
  onStartAnother,
  onToggleFavorite,
  favorites,
  onNavigate,
  onBack,
  onOpenMenu,
  onEditProduct,
  categoryId,
}) => {
  const { settings, stock } = useStore();
  const hasGeneric = product.optionGroups !== undefined || Boolean(product.referenceStep && productOrderMode(product) === "simple");
  const groups = product.optionGroups ?? [];
  const [referenceBusy, setReferenceBusy] = useState(false);
  const [references, setReferences] = useState<OrderReferences>(() => editingItem?.references ?? { draft: crypto.randomUUID(), text: "", photos: [] });
  const [legacyStep, setLegacyStep] = useState(0);
  const cleanSelections = (value: Selections): Selections =>
    Object.fromEntries(
      groups.map((g) => [
        g.id,
        (value[g.id] ?? []).filter((id) => g.options.some((o) => o.id === id)),
      ]),
    );
  const [selections, setSelections] = useState<Selections>(() =>
    cleanSelections(editingItem?.selections ?? {}),
  );
  const optionsError = selectionProblem(groups, selections);
  const preorderOnly = settings.preorder_only !== false;
  const MASSAS_BT = cakeOptions(settings.cake_masses).map((v) => ({
    label: v.label,
    extra: v.extra_cents / 100,
  }));
  const RECHEIOS_BT = cakeOptions(settings.cake_fillings).map((v) => ({
    label: v.label,
    extra: v.extra_cents / 100,
  }));
  const [saleMode, setSaleMode] = useState<"ready" | "preorder">(
    editingItem?.mode || product.saleModes?.[0] || "preorder",
  );
  const [hero, setHero] = useState(product.image);
  const gallery = settings.gallery.filter((g) => g.category_id === categoryId);
  const [quantity, setQuantity] = useState(editingItem?.quantity || 1);
  const [observations, setObservations] = useState(
    editingItem?.observations || "",
  );
  const [tamanho, setTamanho] = useState(editingItem?.tamanho || "");
  const [massa, setMassa] = useState(editingItem?.massa || "");
  const [recheio1, setRecheio1] = useState(editingItem?.recheio1 || "");
  const [recheio2, setRecheio2] = useState(editingItem?.recheio2 || "");
  const [tema, setTema] = useState(editingItem?.tema || "");
  const [variant, setVariant] = useState(editingItem?.variant || "");
  const [selectedFlavors, setSelectedFlavors] = useState<string[]>(
    editingItem?.selectedFlavors || [],
  );
  const sauce = editingItem?.selectedSauce ?? "";

  React.useEffect(() => {
    if (editingItem) {
      setQuantity(editingItem.quantity);
      setObservations(editingItem.observations || "");
      setTamanho(editingItem.tamanho || "");
      setMassa(editingItem.massa || "");
      setRecheio1(editingItem.recheio1 || "");
      setRecheio2(editingItem.recheio2 || "");
      setTema(editingItem.tema || "");
      setVariant(editingItem.variant || "");
      setSelectedFlavors(editingItem.selectedFlavors || []);
      setSelections(cleanSelections(editingItem.selections ?? {}));
    } else {
      setQuantity(1);
      setObservations("");
      setTamanho("");
      setMassa("");
      setRecheio1("");
      setRecheio2("");
      setTema("");
      setVariant("");
      setSelectedFlavors([]);
      setSelections({});
    }
  }, [editingItem]);

  const isFav = favorites.includes(product.id);
  const [favoriteNotice, setFavoriteNotice] = useState("");
  React.useEffect(() => {
    if (!favoriteNotice) return;
    const timer = setTimeout(() => setFavoriteNotice(""), 2600);
    return () => clearTimeout(timer);
  }, [favoriteNotice]);
  const isSimples = product.simples === true;
  const orderMode = productOrderMode(product);
  const isConfiguravel = !hasGeneric && orderMode !== "simple";
  const hasBoxOptions = orderMode === "brigadeiros" || orderMode === "salgados";

  const tamanhos =
    orderMode === "cake" && product.variants?.length
      ? product.variants
      : THEMED_CAKE_SIZES;

  // Preço calculado dinamicamente
  const calculatedPrice = useMemo(() => {
    if (hasGeneric)
      return (
        ((Math.round(product.price * 100) + optionsExtra(groups, selections)) *
          quantity) /
        100
      );
    if (!isConfiguravel) return product.price * quantity;

    if (hasBoxOptions && product.variants) {
      const vPrice =
        product.variants.find((v) => v.label === variant)?.price ?? 0;
      return vPrice * quantity;
    }

    const basePrice = tamanhos.find((t) => t.label === tamanho)?.price ?? 0;
    const massaExtra = MASSAS_BT.find((m) => m.label === massa)?.extra ?? 0;
    const r1Extra = RECHEIOS_BT.find((r) => r.label === recheio1)?.extra ?? 0;
    const r2Extra =
      recheio2 && recheio2 !== recheio1
        ? (RECHEIOS_BT.find((r) => r.label === recheio2)?.extra ?? 0)
        : 0;
    return (basePrice + massaExtra + r1Extra + r2Extra) * quantity;
  }, [
    isConfiguravel,
    product.price,
    quantity,
    tamanho,
    massa,
    recheio1,
    recheio2,
    variant,
    hasBoxOptions,
    product.variants,
    tamanhos,
    settings.cake_masses,
    settings.cake_fillings,
    hasGeneric,
    groups,
    selections,
  ]);

  // Lógica: 1º clique = seleciona, 2º no mesmo = duplica ("só esse"), 3º = cancela
  const handleRecheioSelect = (r: string) => {
    if (recheio1 === r && recheio2 === r) {
      setRecheio1("");
      setRecheio2("");
    } else if (recheio1 === r && !recheio2) {
      setRecheio2(r); // duplica → "só esse recheio"
    } else if (recheio2 === r && recheio1 !== r) {
      setRecheio2("");
    } else if (!recheio1) {
      setRecheio1(r);
    } else if (!recheio2) {
      setRecheio2(r);
    } else {
      setRecheio1(r);
      setRecheio2("");
    }
  };

  const available = stockFor(
    stock,
    product.id,
    orderMode === "cake" ? tamanho : variant,
  );
  const flavorLimit =
    product.variants?.find((v) => v.label === variant)?.maxFlavors ??
    product.flavors?.length ??
    0;
  const canAdd = product.published !== false &&
    (preorderOnly || saleMode !== "ready" || quantity <= available) &&
    (!hasGeneric || !optionsError) &&
    (hasGeneric || !hasBoxOptions || selectedFlavors.length <= flavorLimit) &&
    (!isConfiguravel ||
      (hasBoxOptions
        ? !!product.variants?.some((option) => option.label === variant)
        : tamanhos.some((option) => option.label === tamanho) &&
          massa !== "" &&
          recheio1 !== ""));

  const attachment = product.referenceStep && (references.text.trim() || references.photos.length) ? references : undefined;
  const legacySteps = (hasBoxOptions ? (product.flavors?.length ? 2 : 1) : 3) + Number(!!product.referenceStep);
  const legacyValid = hasBoxOptions
    ? (legacyStep === 0 ? !!variant : selectedFlavors.length <= flavorLimit)
    : [!!tamanho, !!massa, !!recheio1][legacyStep] ?? true;
  const guided = isConfiguravel || groups.length > 0 || Boolean(product.referenceStep);
  const handleAdd = () => {
    if (!canAdd || referenceBusy) return;
    if (hasGeneric) {
      const next = {
        mode: "preorder" as const,
        selections,
        observations,
        references: attachment,
        quantity,
        basePrice: product.price,
      };
      if (editingItem && onUpdateCartItem)
        onUpdateCartItem(
          editingItem.cartId,
          { ...product, price: calculatedPrice / quantity },
          next,
        );
      else onAddToCart({ ...product, price: calculatedPrice / quantity }, next);
      onBack();
      return;
    }
    const options = hasBoxOptions
      ? {
          mode: preorderOnly ? "preorder" : saleMode,
          variant,
          selectedFlavors,
          observations,
          references: attachment,
          quantity,
        }
      : {
          mode: preorderOnly ? "preorder" : saleMode,
          massa,
          recheio1,
          recheio2,
          observations,
          references: attachment,
          quantity,
          tamanho,
          tema,
        };

    if (editingItem && onUpdateCartItem) {
      if (isConfiguravel) {
        onUpdateCartItem(
          editingItem.cartId,
          { ...product, price: calculatedPrice / quantity },
          options,
        );
      } else {
        onUpdateCartItem(editingItem.cartId, product, {
          mode: preorderOnly ? "preorder" : saleMode,
          sauce,
          observations,
          references: attachment,
          quantity,
        });
      }
    } else {
      if (isConfiguravel) {
        onAddToCart({ ...product, price: calculatedPrice / quantity }, options);
      } else {
        onAddToCart(product, {
          mode: preorderOnly ? "preorder" : saleMode,
          sauce,
          observations,
          references: attachment,
          quantity,
        });
      }
    }
    onBack();
  };

  const fmtExtra = (extra: number) => "+" + formatEuros(extra);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="product-detail-page"
    >
      <div className="detail-sticky">
        <header className="detail-toolbar" aria-label="Navegação da ficha">
          <button type="button" className="detail-control" onClick={onBack} aria-label="Voltar"><ArrowLeft size={22} strokeWidth={1.6} /></button>
          <span>Detalhes</span>
          <button type="button" className="detail-control" onClick={onOpenMenu} aria-label="Abrir menu"><Menu size={25} strokeWidth={1.5} /></button>
        </header>
        <ProductCard variant="detail" className="detail-product-card">
          <div className="detail-photo-frame">
            <ProductPhoto src={hero} alt={product.name} className="detail-photo" eager />
            {typeof product.rating === "number" && product.rating > 0 && (
              <span className="detail-rating"><Star size={14} fill="currentColor" aria-hidden="true" /><span>{product.rating.toFixed(1)}</span></span>
            )}
            {onEditProduct && <>
              <ProductEditButton product={product} onEdit={onEditProduct} overlay />
              <span className="publication-badge" data-published={product.published !== false}>{product.published === false ? "Rascunho" : "Publicado"}</span>
            </>}
          </div>
          <div className="detail-product-copy">
            <h1>{product.name}</h1>
            <p className="detail-category">{product.category}</p>
            <p className="detail-price">{formatEuros(calculatedPrice || product.price)}</p>
          </div>
        </ProductCard>
      </div>
      <div className="detail-scroll">
        <section className="detail-description" aria-labelledby="detail-description-title">
          <h2 id="detail-description-title">Descrição</h2>
          <p>{product.description}</p>
        </section>
            {editingItem && onStartAnother && (
              <div className="product-cart-context">
                <p>Está a editar um item do carrinho.</p>
                <button
                  type="button"
                  className="ui-secondary"
                  onClick={onStartAnother}
                >
                  <Plus size={16} />
                  Adicionar outro com novas escolhas
                </button>
              </div>
            )}

            {hasGeneric && (groups.length > 0 || product.referenceStep) && (
              <ProductChoices groups={groups} selections={selections} onChange={setSelections}
                referenceStep={product.referenceStep ? <ReferenceStep value={references} onChange={setReferences} onBusy={setReferenceBusy} /> : undefined}
                referenceSummary={attachment ? [attachment.text, attachment.photos.length ? attachment.photos.length + " foto(s)" : ""].filter(Boolean).join(" · ") : undefined}
                canConfirm={canAdd && !referenceBusy} onConfirm={handleAdd} busy={referenceBusy} />
            )}
            {isConfiguravel && <section className="detail-step-card">
              <div className="detail-step-navigation detail-legacy-navigation">
                {legacyStep < legacySteps ? <>
                  <button type="button" className="detail-control" aria-label="Etapa anterior" disabled={legacyStep === 0 || referenceBusy} onClick={() => setLegacyStep(legacyStep - 1)}>←</button>
                  <span aria-live="polite">{legacyStep + 1} de {legacySteps}</span>
                  <button type="button" className="detail-control" aria-label="Avançar para a próxima etapa" disabled={!legacyValid || referenceBusy} onClick={() => setLegacyStep(legacyStep + 1)}>→</button>
                </> : <h2 className="type-item">Basta conferir e confirmar!</h2>}
              </div>
            {/* ── BRIGADEIROS / SALGADOS ── */}
            {isConfiguravel && hasBoxOptions && legacyStep < 2 && (
              <div className="divide-y divide-black/[0.06]">
                {/* Tamanho da Caixa / Quantidade */}
                {legacyStep === 0 && <Section
                  title={
                    orderMode === "salgados"
                      ? "Selecione a quantidade"
                      : "Selecione o tamanho da caixa"
                  }
                  done={!!variant}
                >
                  {product.variants?.map((v) => (
                    <RadioRow
                      key={v.label}
                      label={v.label}
                      priceLabel={formatEuros(v.price)}
                      selected={variant === v.label}
                      onClick={() => {
                        setVariant(v.label);
                        setSelectedFlavors((current) =>
                          current.slice(
                            0,
                            v.maxFlavors ?? product.flavors?.length ?? 0,
                          ),
                        );
                      }}
                    />
                  ))}
                </Section>}

                {/* Sabores / Opções */}
                {legacyStep === 1 && product.flavors && product.flavors.length > 0 && (
                  <Section
                    title={
                      orderMode === "salgados"
                        ? "Escolha as opções"
                        : "Escolha os sabores"
                    }
                    optional
                    hint={
                      variant
                        ? "Escolha até " +
                          flavorLimit +
                          " opções. Detalhe as quantidades nas observações."
                        : "Escolha primeiro o tamanho da caixa."
                    }
                  >
                    {product.flavors.map((f) => {
                      const sel = selectedFlavors.includes(f);
                      return (
                        <CheckRow
                          key={f}
                          label={f}
                          selected={sel}
                          onClick={() => {
                            if (sel) {
                              setSelectedFlavors(
                                selectedFlavors.filter((x) => x !== f),
                              );
                            } else {
                              if (selectedFlavors.length >= flavorLimit) return;
                              if (f === "Tudo misturado") {
                                setSelectedFlavors(["Tudo misturado"]);
                              } else {
                                setSelectedFlavors([
                                  ...selectedFlavors.filter(
                                    (x) => x !== "Tudo misturado",
                                  ),
                                  f,
                                ]);
                              }
                            }
                          }}
                        />
                      );
                    })}
                  </Section>
                )}

              </div>
            )}

            {/* ── BOLOS TEMÁTICOS ── */}
            {isConfiguravel && !hasBoxOptions && legacyStep < 3 && (
              <div className="divide-y divide-black/[0.06]">
                {/* Tamanho */}
                {legacyStep === 0 && <Section title="Selecione o tamanho" done={!!tamanho}>
                  {tamanhos.map((t) => (
                    <RadioRow
                      key={t.label}
                      label={t.label}
                      priceLabel={formatEuros(t.price)}
                      selected={tamanho === t.label}
                      onClick={() => setTamanho(t.label)}
                    />
                  ))}
                </Section>}

                {/* Massa */}
                {legacyStep === 1 && <Section title="Selecione a massa" done={!!massa}>
                  {MASSAS_BT.map((m) => (
                    <RadioRow
                      key={m.label}
                      label={m.label}
                      priceLabel={m.extra > 0 ? fmtExtra(m.extra) : undefined}
                      selected={massa === m.label}
                      onClick={() => setMassa(m.label)}
                    />
                  ))}
                </Section>}

                {/* Recheio */}
                {legacyStep === 2 && <Section
                  title="Escolha o recheio"
                  done={!!recheio1}
                  hint="Até 2 opções. Clique 2x no mesmo para usar só ele."
                >
                  {RECHEIOS_BT.map((r) => {
                    const sel = recheio1 === r.label || recheio2 === r.label;
                    const isDouble =
                      recheio1 === r.label && recheio2 === r.label;
                    return (
                      <CheckRow
                        key={r.label}
                        label={isDouble ? `${r.label} (somente este)` : r.label}
                        priceLabel={r.extra > 0 ? fmtExtra(r.extra) : undefined}
                        selected={sel}
                        onClick={() => handleRecheioSelect(r.label)}
                      />
                    );
                  })}
                </Section>}

              </div>
            )}

              {product.referenceStep && legacyStep === legacySteps - 1 && (
                <div className="detail-reference-step">
                  <h2 className="type-item">Referências</h2>
                  <ReferenceStep value={references} onChange={setReferences} onBusy={setReferenceBusy} />
                </div>
              )}
              {legacyStep === legacySteps ? <div className="detail-step-summary">
                <p>{[variant || tamanho, massa, recheio1, recheio2, ...selectedFlavors].filter(Boolean).join(" · ")}</p>
                {attachment && <p>{attachment.text || attachment.photos.length + " foto(s) de referência"}</p>}
                <div className="form-actions">
                  <button type="button" className="ui-secondary" onClick={() => setLegacyStep(0)}>Editar</button>
                  <button type="button" className="ui-primary" disabled={!canAdd} onClick={handleAdd}>Confirmar</button>
                </div>
              </div> : <button type="button" className="ui-primary detail-next" disabled={!legacyValid || referenceBusy} onClick={() => setLegacyStep(legacyStep + 1)}>Avançar</button>}
            </section>}
            {/* ── BOLOS CASEIROS (simples) ── */}
            {!hasGeneric && isSimples && (
              <div className="divide-y divide-black/[0.06]">
                <Section title="Observações" optional>
                  <textarea
                    value={observations}
                    maxLength={300}
                    onChange={(e) => setObservations(e.target.value)}
                    placeholder="Algo especial que devemos saber?"
                    className="w-full h-20 bg-subtle rounded-xl p-3.5 text-base text-on-surface border border-black/8 focus:border-primary/30 outline-none transition-all resize-none placeholder:text-muted mt-1"
                  />
                </Section>
              </div>
            )}

            {/* ── GENÉRICO (Doces, Salgados, Kit Festa) ── */}
            {!hasGeneric && !isSimples && !isConfiguravel && (
              <Section title="Observações" optional>
                <textarea
                  value={observations}
                  maxLength={300}
                  onChange={(e) => setObservations(e.target.value)}
                  placeholder="Alguma preferência ou pedido especial?"
                  className="w-full h-20 bg-subtle rounded-xl p-3.5 text-base text-on-surface border border-black/8 focus:border-primary/30 outline-none transition-all resize-none placeholder:text-muted mt-1"
                />
              </Section>
            )}
      </div>

      {/* ── Barra de ação fixa ── */}
      {!guided && <div className="product-purchase-bar detail-buy-bar">
        <div className="page-width flex flex-wrap items-center gap-2 py-2 sm:gap-4">
          <button type="button" className="detail-control" aria-label="Favorito" aria-pressed={isFav} onClick={(event) => {
            onToggleFavorite(product.id, event);
            setFavoriteNotice(isFav ? "Removido dos favoritos" : "Guardado nos favoritos");
          }}><Heart size={18} fill={isFav ? "currentColor" : "none"} aria-hidden="true" /></button>
          <span role="status" className="sr-only">{favoriteNotice}</span>
          {/* Quantidade */}
          <div className="flex shrink-0 items-center rounded-xl bg-muted-fill">
            <button
              type="button"
              aria-label="Diminuir quantidade"
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              className="ui-icon-action"
            >
              <Minus size={14} aria-hidden="true" />
            </button>
            <span className="w-6 text-center text-sm tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              aria-label="Aumentar quantidade"
              onClick={() => setQuantity(quantity + 1)}
              className="ui-icon-action"
            >
              <Plus size={14} aria-hidden="true" />
            </button>
          </div>

          {/* Botão */}
          <button
            type="button"
            onClick={handleAdd}
            disabled={!canAdd}
            className="ui-primary flex min-w-40 flex-1 items-center justify-between gap-2 text-left"
          >
            <div className="flex items-center gap-2">
              <ShoppingCart
                size={15}
                className="hidden shrink-0 sm:block"
                aria-hidden="true"
              />
              <span>{editingItem ? "Atualizar no carrinho" : "Adicionar"}</span>
            </div>
            {calculatedPrice > 0 && (
              <span className="whitespace-nowrap tabular-nums">
                {formatEuros(calculatedPrice)}
              </span>
            )}
          </button>
        </div>
      </div>}
    </motion.div>
  );
};
