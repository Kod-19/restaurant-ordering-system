import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { Minus, Plus, Search, X } from "lucide-react";
import { api } from "../../api/client";
import { DishImage } from "../../components/DishImage";
import { DishModal } from "../../components/DishModal";
import { formatMoney } from "../../lib/formatMoney";
import { useCart } from "../../context/CartContext";

export function MenuPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = searchParams.get("category");
  const [selectedCategoryId, setSelectedCategoryId] = useState(
    initialCat ? Number(initialCat) : "all"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDish, setSelectedDish] = useState(null);

  const {
    items: cartItems,
    addItem,
    addConfiguredItem,
    updateQuantity,
    itemCount,
    subtotalPesewas,
  } = useCart();

  const { data: categories, isLoading, error } = useQuery({
    queryKey: ["menu"],
    queryFn: api.getMenu,
  });

  const handleCategoryChange = (catId) => {
    setSelectedCategoryId(catId);
    if (catId === "all") {
      searchParams.delete("category");
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ category: String(catId) }, { replace: true });
    }
  };

  const getCartQty = (id) =>
    cartItems.find((entry) => entry.id === id)?.quantity || 0;

  const visibleCategories = useMemo(() => {
    const base =
      selectedCategoryId === "all"
        ? categories || []
        : (categories || []).filter((c) => c.id === selectedCategoryId);

    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;

    return base
      .map((cat) => ({
        ...cat,
        items: cat.items.filter(
          (item) =>
            item.name.toLowerCase().includes(q) ||
            (item.description || "").toLowerCase().includes(q)
        ),
      }))
      .filter((cat) => cat.items.length > 0);
  }, [categories, selectedCategoryId, searchQuery]);

  return (
    <>
      <Helmet>
        <title>Menu — Mama Esi&apos;s Kitchen</title>
      </Helmet>

      <div className="mb-5">
        <h1 className="text-2xl font-semibold text-text mb-1">Menu</h1>
        <p className="text-sm text-text-muted">
          Tap any item to add it to your cart.
        </p>
      </div>

      <div className="relative mb-4">
        <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search dishes (e.g. jollof, tilapia, sobolo)..."
          aria-label="Search menu"
          className="w-full pl-9 pr-10 min-h-[44px] border rounded-md bg-surface text-sm text-text"
        />
        {searchQuery && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setSearchQuery("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-text-muted hover:text-text cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {categories && categories.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6">
          <button
            type="button"
            onClick={() => handleCategoryChange("all")}
            className={`px-4 min-h-[44px] rounded-md border text-sm font-medium whitespace-nowrap cursor-pointer ${
              selectedCategoryId === "all"
                ? "bg-accent text-white border-accent"
                : "bg-surface text-text-muted hover:text-text"
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryChange(cat.id)}
              className={`px-4 min-h-[44px] rounded-md border text-sm font-medium whitespace-nowrap cursor-pointer ${
                selectedCategoryId === cat.id
                  ? "bg-accent text-white border-accent"
                  : "bg-surface text-text-muted hover:text-text"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      {isLoading && (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-surface border rounded-lg p-4 h-28" />
          ))}
        </div>
      )}

      {error && (
        <div className="bg-surface border rounded-lg p-6 text-center text-danger">
          Could not load the menu. Please make sure the backend server is running.
        </div>
      )}

      {!isLoading && !error && visibleCategories.length === 0 && (
        <div className="bg-surface border rounded-lg p-8 text-center space-y-3">
          <p className="text-text-muted">
            No dishes found{searchQuery ? ` for "${searchQuery}"` : ""}.
          </p>
          {(searchQuery || selectedCategoryId !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                handleCategoryChange("all");
              }}
              className="px-4 min-h-[44px] rounded-md border bg-surface text-sm font-medium text-text hover:bg-surface-muted cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      )}

      {!isLoading && !error && visibleCategories.length > 0 && (
        <div className="space-y-8 pb-24">
          {visibleCategories.map((category) => (
            <section key={category.id}>
              <h2 className="text-lg font-semibold text-text mb-3">
                {category.name}
              </h2>

              {category.items.length === 0 ? (
                <p className="text-sm text-text-muted">No items available.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {category.items.map((item) => {
                    const qty = getCartQty(item.id);
                    return (
                      <div
                        key={item.id}
                        onClick={() => item.is_available && setSelectedDish(item)}
                        className={`bg-surface border rounded-lg p-4 flex gap-4 ${
                          item.is_available
                            ? "cursor-pointer hover:bg-surface-muted/40"
                            : "grayscale opacity-60 cursor-not-allowed"
                        }`}
                      >
                        <DishImage item={item} />

                        <div className="flex-1 flex flex-col justify-between min-w-0">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <h3 className="font-medium text-text">
                                  {item.name}
                                </h3>
                                {!item.is_available && (
                                  <span className="px-2 py-1 rounded-full bg-surface-muted text-danger text-xs font-semibold">
                                    Sold out
                                  </span>
                                )}
                              </div>
                              <span className="font-semibold text-text whitespace-nowrap">
                                {formatMoney(item.price_pesewas)}
                              </span>
                            </div>
                            {item.description && (
                              <p className="text-sm text-text-muted mt-1">
                                {item.description}
                              </p>
                            )}
                          </div>

                          <div className="mt-3" onClick={(e) => e.stopPropagation()}>
                            {!item.is_available ? (
                              <button
                                type="button"
                                disabled
                                className="px-4 min-h-[44px] rounded-md border bg-surface-muted text-sm font-medium text-text-muted cursor-not-allowed"
                              >
                                Sold out
                              </button>
                            ) : qty === 0 ? (
                              <button
                                type="button"
                                onClick={() => addItem(item)}
                                className="px-4 min-h-[44px] rounded-md border bg-surface text-sm font-medium text-text hover:bg-surface-muted cursor-pointer"
                              >
                                Add to cart
                              </button>
                            ) : (
                              <div className="inline-flex items-center border rounded-md bg-surface">
                                <button
                                  type="button"
                                  aria-label={`Decrease quantity of ${item.name}`}
                                  onClick={() => updateQuantity(item.id, qty - 1)}
                                  className="w-11 h-11 flex items-center justify-center text-text hover:bg-surface-muted cursor-pointer"
                                >
                                  <Minus className="w-4 h-4" />
                                </button>
                                <span className="px-3 text-sm font-semibold">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Increase quantity of ${item.name}`}
                                  onClick={() => updateQuantity(item.id, qty + 1)}
                                  className="w-11 h-11 flex items-center justify-center text-text hover:bg-surface-muted cursor-pointer"
                                >
                                  <Plus className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          ))}
        </div>
      )}

      {itemCount > 0 && (
        <div className="fixed bottom-20 sm:bottom-4 left-4 right-4 z-30 max-w-4xl mx-auto">
          <Link
            to="/cart"
            className="flex items-center justify-between px-5 min-h-[52px] rounded-lg bg-accent text-white font-medium hover:bg-accent-hover"
          >
            <span>
              View cart ({itemCount} {itemCount === 1 ? "item" : "items"})
            </span>
            <span>{formatMoney(subtotalPesewas)}</span>
          </Link>
        </div>
      )}

      <DishModal
        dish={selectedDish}
        onClose={() => setSelectedDish(null)}
        onAdd={addConfiguredItem}
      />
    </>
  );
}
