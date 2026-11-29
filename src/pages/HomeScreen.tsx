import { type ReactNode } from "react";
import { motion } from "framer-motion";
import type { CatalogCategory, Product } from "../config/types";
import type { StorePresentation } from "../features/products/storePresentation";
import { filterCatalog } from "../features/products/catalogFilter";
import { CatalogGrid, type CatalogActions } from "../components/CatalogGrid";
import { CategoryEditButton } from "../components/CategoryEditButton";
import { Header } from "../components/Header";

interface HomeScreenProps extends CatalogActions {
  products: Product[];
  categories: CatalogCategory[];
  onOpenMenu: () => void;
  isAdmin: boolean;
  catalogNotice: ReactNode;
  presentation: StorePresentation;
  selection: string | null;
  onSelect: (value: string) => void;
  onEditCategory?: (id: string) => void;
}

export function HomeScreen({
  products,
  categories,
  onOpenMenu,
  isAdmin,
  catalogNotice,
  presentation,
  selection,
  onSelect,
  onEditCategory,
  ...actions
}: HomeScreenProps) {
  const current =
    selection === "" || selection === null
      ? undefined
      : (categories.find(
          (category) => (category.id ?? category.name) === selection,
        ) ?? categories[0]);
  const results = filterCatalog(products, current, "", "");
  function chooseCategory(id: string) {
    onSelect(id);
  }
  const groups = new Map<string, Product[]>();
  if (!current) {
    for (const category of categories) groups.set(category.name, []);
    for (const product of results) {
      const items = groups.get(product.category);
      if (items) items.push(product);
      else groups.set(product.category, [product]);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen bg-porcelain pb-32"
    >
      <section aria-labelledby="home-greeting" className="store-masthead">
        <Header onOpenMenu={onOpenMenu} />
        <div className="page-width pb-3 pt-2 sm:pb-4 sm:pt-8">
          <h1 id="home-greeting" className="type-display text-on-strong">
            {isAdmin
              ? "Olá, " + presentation.admin_name + "!"
              : presentation.home_title}
          </h1>
          <p className="mt-1 text-sm text-on-primary">
            {presentation.home_description}
          </p>
        </div>
      </section>
      <div className="page-width space-y-4 pt-2 sm:pt-4">
        {catalogNotice}
        <nav aria-labelledby="category-title">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <h2 id="category-title" className="type-section text-on-surface">
              Categorias
            </h2>
            {current && (
              <CategoryEditButton category={current} onEdit={onEditCategory} />
            )}
          </div>
          <div
            className="category-rail"
            role="group"
            aria-label="Filtrar por categoria"
          >
            <button
              type="button"
              className="category-pill"
              aria-pressed={!current}
              onClick={() => chooseCategory("")}
            >
              Todos
            </button>
            {categories.map((category) => {
              const id = category.id ?? category.name;
              return (
                <button
                  type="button"
                  key={id}
                  className="category-pill"
                  aria-pressed={current === category}
                  onClick={() => chooseCategory(id)}
                >
                  {category.name}
                </button>
              );
            })}
          </div>
        </nav>
        <section aria-label="Produtos" className="catalog-sections">
          <p
            role="status"
            className={!results.length ? "py-2 text-sm text-muted" : "sr-only"}
          >
            {results.length
              ? results.length +
                (results.length === 1 ? " produto" : " produtos")
              : "Nenhum produto encontrado."}
          </p>
          {current ? (
            <CatalogGrid products={results} {...actions} />
          ) : (
            Array.from(
              groups,
              ([name, items]) =>
                items.length > 0 && (
                  <section
                    key={name}
                    aria-label={name}
                    className="catalog-category"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="type-section">{name}</h2>
                      <CategoryEditButton
                        category={
                          categories.find(
                            (category) => category.name === name,
                          ) ?? { name }
                        }
                        onEdit={onEditCategory}
                      />
                    </div>
                    <CatalogGrid products={items} {...actions} />
                  </section>
                ),
            )
          )}
        </section>
      </div>
    </motion.div>
  );
}
