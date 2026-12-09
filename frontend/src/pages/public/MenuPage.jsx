import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { Minus, Plus, Utensils } from "lucide-react";
import { api } from "../../api/client";
import { formatMoney } from "../../lib/formatMoney";
import { useCart } from "../../context/CartContext";

export function MenuPage() {
  const [selectedCategoryId, setSelectedCategoryId] = useState("all");
  const { items: cartItems, addItem, updateQuantity, itemCount, subtotalPesewas } =
    useCart();

  const { data: categories, isLoading, error } = useQuery({
    queryKey: ["menu"],
    queryFn: api.getMenu,
  });

  const getCartQty = (id) =>
    cartItems.find((entry) => entry.id === id)?.quantity || 0;

  const visibleCategories =
    selectedCategoryId === "all"
      ? categories || []
      : (categories || []).filter((c) => c.id === selectedCategoryId);

  return (
    <>
      <Helmet>
        <title>Menu — Mama Esi&apos;s Kitchen</title>
      </Helmet>

      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-text mb-1">Menu</h1>
        <p className="text-sm text-text-muted">
          Tap any item to add it to your cart.
        </p>
      </div>

      {categories && categories.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6">
          <button
            type="button"
            onClick={() => setSelectedCategoryId("all")}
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
              onClick={() => setSelectedCategoryId(cat.id)}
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

      {!isLoading && !error && (
        <div className="space-y-8 pb-20">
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
                        className="bg-surface border rounded-lg p-4 flex gap-4"
                      >
                        <div className="w-20 h-20 rounded-md bg-surface-muted border shrink-0 flex items-center justify-center overflow-hidden">
                          {item.image_url ? (
                            <img
                              src={item.image_url}
                              alt={item.name}
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Utensils className="w-5 h-5 text-text-muted" />
                          )}
                        </div>

                        <div className="flex-1 flex flex-col justify-between min-w-0">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-medium text-text">
                                {item.name}
                              </h3>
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

                          <div className="mt-3">
                            {qty === 0 ? (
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
        <div className="fixed bottom-4 left-4 right-4 z-30 max-w-4xl mx-auto">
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
    </>
  );
}
