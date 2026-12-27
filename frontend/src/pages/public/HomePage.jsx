import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { Minus, Plus } from "lucide-react";
import { api } from "../../api/client";
import { DishImage } from "../../components/DishImage";
import { formatMoney } from "../../lib/formatMoney";
import { useCart } from "../../context/CartContext";

export function HomePage() {
  const { items: cartItems, addItem, updateQuantity } = useCart();
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: api.getSettings,
  });
  const { data: categories, isLoading } = useQuery({
    queryKey: ["menu"],
    queryFn: api.getMenu,
  });

  const featured = (categories || [])
    .flatMap((cat) => cat.items)
    .filter((item) => item.is_popular);
  const getCartQty = (id) =>
    cartItems.find((entry) => entry.id === id)?.quantity || 0;

  return (
    <>
      <Helmet>
        <title>Mama Esi&apos;s Kitchen — Order Online</title>
      </Helmet>

      <section className="bg-surface border rounded-lg p-6 sm:p-8 mb-6">
        <p className="text-sm text-accent font-medium mb-2">
          Osu, Accra · Freshly prepared daily
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold text-text mb-3">
          Order Ghanaian favourites for delivery or pickup
        </h1>
        <p className="text-text-muted max-w-xl mb-6">
          Browse the menu, customise your order, and pay upfront with Mobile Money
          or card. Track your order live from the kitchen to your door.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/menu"
            className="inline-flex items-center justify-center px-5 min-h-[44px] rounded-md bg-accent text-white font-medium hover:bg-accent-hover"
          >
            Browse full menu
          </Link>
          <Link
            to="/cart"
            className="inline-flex items-center justify-center px-4 min-h-[44px] rounded-md border bg-surface text-sm font-medium text-text hover:bg-surface-muted"
          >
            View cart
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8">
        <div className="bg-surface border rounded-lg p-4">
          <p className="text-xs text-text-muted uppercase font-medium">Status</p>
          <p
            className={`text-sm font-semibold mt-1 ${
              settings?.is_open === false ? "text-danger" : "text-success"
            }`}
          >
            {settings?.is_open === false ? "Currently closed" : "Open for orders"}
          </p>
        </div>
        <div className="bg-surface border rounded-lg p-4">
          <p className="text-xs text-text-muted uppercase font-medium">
            Delivery &amp; Pickup
          </p>
          <p className="text-sm font-semibold text-text mt-1">
            {settings
              ? `Delivery ${formatMoney(settings.delivery_fee_pesewas)} · Free pickup`
              : "Delivery & free pickup"}
          </p>
        </div>
        <div className="bg-surface border rounded-lg p-4">
          <p className="text-xs text-text-muted uppercase font-medium">Payment</p>
          <p className="text-sm font-semibold text-text mt-1">
            Mobile Money &amp; Card
          </p>
        </div>
      </section>

      {categories && categories.length > 0 && (
        <section className="mb-8">
          <h2 className="text-sm font-medium text-text-muted mb-3">
            Browse by category
          </h2>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/menu?category=${cat.id}`}
                className="px-4 min-h-[44px] inline-flex items-center rounded-md border bg-surface text-sm font-medium text-text hover:bg-surface-muted"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-text">Popular dishes</h2>
          <Link to="/menu" className="text-sm text-accent font-medium hover:underline">
            View all
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-surface border rounded-lg h-80" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {featured.map((item) => {
              const qty = getCartQty(item.id);
              return (
                <div
                  key={item.id}
                  className={`bg-surface border rounded-lg overflow-hidden flex flex-col justify-between ${
                    item.is_available ? "" : "grayscale opacity-60"
                  }`}
                >
                  <div>
                    <DishImage
                      item={item}
                      className="w-full h-48 sm:h-52 bg-surface-muted border-b flex items-center justify-center overflow-hidden"
                      iconClassName="w-7 h-7 text-text-muted"
                    />

                    <div className="p-4 pb-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-text">{item.name}</h3>
                          {!item.is_available && (
                            <span className="px-2 py-1 rounded-full bg-surface-muted text-danger text-xs font-semibold">
                              Sold out
                            </span>
                          )}
                        </div>
                        <span className="font-mono font-bold text-base text-accent tabular-nums whitespace-nowrap">
                          {formatMoney(item.price_pesewas)}
                        </span>
                      </div>
                      {item.description && (
                        <p className="text-sm text-text-muted mt-1 line-clamp-2">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="p-4 pt-2">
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
                        <span className="px-3 text-sm font-semibold">{qty}</span>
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
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
