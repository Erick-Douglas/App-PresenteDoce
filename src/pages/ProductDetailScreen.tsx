import { PageHeader } from "../components/PageHeader";
import { ProductCard, ProductCardImage } from "../components/ProductCard";
import { ReferenceSummary } from "../components/ReferenceSummary";
import { ReferenceStep } from "../components/ReferenceStep";
import type { OrderReferences } from "../config/types";
import { ProductChoices } from "../components/ProductChoices";
import { configuredPrice, defaultPriceSelections, legacyGroups, selectionProblem, type Selections } from "../features/products/options";
import { motion } from "framer-motion";
import { CheckCircle2, Minus, Plus } from "lucide-react";
import React, { useMemo, useState } from "react";
import { ProductEditButton } from "../components/ProductEditButton";
import { THEMED_CAKE_SIZES } from "../config/constants";
import { CartItem, Product, View } from "../config/types";
import { formatEuros } from "../features/checkout/order";
import { options as cakeOptions, stockFor, useStore } from "../features/platform/StoreProvider";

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

export const ProductDetailScreen: React.FC<ProductDetailScreenProps> = ({
  product,
  onAddToCart,
  onUpdateCartItem,
  editingItem,
  onBack,
  onOpenMenu,
  onEditProduct,
}) => {
  const { settings, stock } = useStore();
  const hasGeneric = product.optionGroups !== undefined;
  const groups = useMemo(
    () =>
      product.optionGroups ??
      legacyGroups(
        {
          ...product,
          orderMode: productOrderMode(product),
          variants: product.variants?.length
            ? product.variants
            : productOrderMode(product) === "cake"
              ? THEMED_CAKE_SIZES
              : product.variants,
        },
        settings,
      ),
    [product, settings],
  );
  const hasSteps = groups.length > 0 || Boolean(product.referenceStep);
  const legacyChoices = !hasGeneric && groups.length > 0;
  const labelsFor = (key: string, values: Selections) => {
    const group = groups.find((g) => g.legacyKey === key);
    return group
      ? (values[group.id] ?? [])
          .map((id) => group.options.find((o) => o.id === id)?.label)
          .filter((v): v is string => !!v)
      : [];
  };
  const [referenceBusy, setReferenceBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const confirming = React.useRef(false);
  const returnTimer = React.useRef<number | undefined>(undefined);
  React.useEffect(() => () => window.clearTimeout(returnTimer.current), []);
  function confirmAndReturn() {
    setConfirmed(true);
    returnTimer.current = window.setTimeout(onBack, 900);
  }
  const [references, setReferences] = useState<OrderReferences>(
    () =>
      editingItem?.references ?? {
        draft: crypto.randomUUID(),
        text: "",
        photos: [],
      },
  );
  const cleanSelections = (value: Selections): Selections =>
    Object.fromEntries(
      groups.map((g) => [
        g.id,
        (value[g.id] ?? []).filter((id) => g.options.some((o) => o.id === id)),
      ]),
    );
  const legacySelections = (item: CartItem | null | undefined): Selections =>
    Object.fromEntries(
      groups.map((g) => [
        g.id,
        g.options
          .filter((o) =>
            (g.legacyKey === "variant"
              ? [item?.variant || item?.tamanho]
              : g.legacyKey === "massa"
                ? [item?.massa]
                : g.legacyKey === "recheios"
                  ? [item?.recheio1, item?.recheio2]
                  : (item?.selectedFlavors ?? [])
            ).includes(o.label),
          )
          .map((o) => o.id),
      ]),
    );
  const [selections, setSelections] = useState<Selections>(() =>
    hasGeneric
      ? cleanSelections(
          editingItem?.selections ?? defaultPriceSelections(groups),
        )
      : legacySelections(editingItem),
  );
  function changeSelections(next: Selections) {
    setSelections(next);
    if (legacyChoices) {
      const v = labelsFor("variant", next)[0] || "";
      setVariant(v);
      setTamanho(v);
      setMassa(labelsFor("massa", next)[0] || "");
      const fillings = labelsFor("recheios", next);
      setRecheio1(fillings[0] || "");
      setRecheio2(fillings[1] || "");
      setSelectedFlavors(labelsFor("flavors", next));
    }
  }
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
  const [saleMode] = useState<"ready" | "preorder">(
    editingItem?.mode || product.saleModes?.[0] || "preorder",
  );
  const [hero] = useState(product.image);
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
      setSelections(
        hasGeneric
          ? cleanSelections(editingItem.selections ?? {})
          : legacySelections(editingItem),
      );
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
      setSelections(
        hasGeneric ? cleanSelections(defaultPriceSelections(groups)) : {},
      );
    }
  }, [editingItem]);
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
        (configuredPrice(Math.round(product.price * 100), groups, selections) *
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

  const available = stockFor(
    stock,
    product.id,
    orderMode === "cake" ? tamanho : variant,
  );
  const flavorLimit =
    product.variants?.find((v) => v.label === variant)?.maxFlavors ??
    product.flavors?.length ??
    0;
  const canAdd =
    product.published !== false &&
    (preorderOnly || saleMode !== "ready" || quantity <= available) &&
    (!(hasGeneric || legacyChoices) || !optionsError) &&
    (hasGeneric || !hasBoxOptions || selectedFlavors.length <= flavorLimit) &&
    (!isConfiguravel ||
      (hasBoxOptions
        ? !!product.variants?.some((option) => option.label === variant)
        : tamanhos.some((option) => option.label === tamanho) &&
          massa !== "" &&
          recheio1 !== ""));

  const attachment =
    product.referenceStep &&
    (references.text.trim() || references.photos.length)
      ? references
      : undefined;
  const handleAdd = () => {
    if (!canAdd || referenceBusy || confirming.current) return;
    confirming.current = true;
    if (hasGeneric) {
      const next = {
        mode: "preorder" as const,
        selections,
        observations,
        quantity,
        basePrice: product.price,
        references: attachment,
      };
      if (editingItem && onUpdateCartItem)
        onUpdateCartItem(
          editingItem.cartId,
          { ...product, price: calculatedPrice / quantity },
          next,
        );
      else onAddToCart({ ...product, price: calculatedPrice / quantity }, next);
      confirmAndReturn();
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
    confirmAndReturn();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="mvp-product-detail bg-subtle"
      data-confirmed={confirmed}
    >
      <div className="detail-sticky">
        <ProductCard variant="detail">
          <div className="detail-hero">
            <PageHeader
              onBack={() => {
                if (!confirmed) onBack();
              }}
              onMenu={() => {
                if (!confirmed) onOpenMenu();
              }}
            />
            <div className="detail-card-media">
              <span
                aria-hidden="true"
                className="detail-photo-backdrop"
                style={{ backgroundImage: "url(" + JSON.stringify(hero) + ")" }}
              />
              <ProductCardImage
                src={hero}
                alt={product.name}
                lazy={false}
                transition="product-feature"
              />
              {onEditProduct && (
                <>
                  <span
                    className="product-publication"
                    data-published={product.published !== false}
                  >
                    {product.published === false ? "Rascunho" : "Publicado"}
                  </span>
                  <ProductEditButton
                    product={product}
                    onEdit={onEditProduct}
                    overlay
                  />
                </>
              )}
            </div>
          </div>
          <div className="detail-card-copy">
            <h1 className="type-module">{product.name}</h1>
            <p>{product.category}</p>
            <div className="detail-price-row">
              <strong className="detail-price">
                {formatEuros(calculatedPrice || product.price * quantity)}
              </strong>
              <div
                className="detail-quantity"
                role="group"
                aria-label="Quantidade do produto"
              >
                <button
                  type="button"
                  aria-label="Diminuir quantidade"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                >
                  <Minus size={16} />
                </button>
                <span aria-live="polite">{quantity}</span>
                <button
                  type="button"
                  aria-label="Aumentar quantidade"
                  onClick={() => setQuantity(quantity + 1)}
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>
            {!hasSteps && (
              <button
                type="button"
                className="ui-primary detail-add"
                disabled={!canAdd || confirmed}
                onClick={handleAdd}
              >
                {editingItem ? "Atualizar no carrinho" : "Adicionar"}
              </button>
            )}
          </div>
        </ProductCard>
      </div>
      <div className="detail-content">
        <section className="detail-description">
          <h2 className="type-section">Descrição</h2>
          <p aria-label="Descrição do produto">
            {product.description}
          </p>
        </section>
        {hasSteps && (
          <ProductChoices
            groups={groups}
            selections={selections}
            onChange={changeSelections}
            summaryTitle={product.name}
            quantity={quantity}
            totalPrice={calculatedPrice}
            referenceStep={
              product.referenceStep ? (
                <ReferenceStep
                  value={references}
                  onChange={setReferences}
                  onBusy={setReferenceBusy}
                />
              ) : undefined
            }
            referenceSummary={
              product.referenceStep ? (
                <ReferenceSummary value={references} />
              ) : undefined
            }
            canConfirm={canAdd && !referenceBusy && !confirmed}
            onConfirm={handleAdd}
            busy={referenceBusy || confirmed}
          />
        )}
      </div>
      {confirmed && (
        <div
          className="detail-cart-confirmation"
          role="status"
          aria-live="polite"
        >
          <div>
            <CheckCircle2 size={36} strokeWidth={1.6} aria-hidden="true" />
            <strong>
              {editingItem
                ? "Atualizado no seu carrinho"
                : "Adicionado ao seu carrinho"}
            </strong>
          </div>
        </div>
      )}
    </motion.div>
  );
};
