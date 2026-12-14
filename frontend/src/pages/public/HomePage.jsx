import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { api } from "../../api/client";
import { formatMoney } from "../../lib/formatMoney";
import { useCart } from "../../context/CartContext";

export function HomePage() {
  const { addItem } = useCart();
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: api.getSettings,
  });
  const { data: categories, isLoading } = useQuery({
    queryKey: ["menu"],
    queryFn: api.getMenu,
  });

  const featured = (categories || []).flatMap((cat) => cat.items).slice(0, 4);

  return (
    <>
      <Helmet>
        <title>Mama Esi&apos;s Kitchen — Order Online</title>
      </Helmet>

      <section className="bg-surface border rounded-lg p-4 sm:p-6 lg:p-8 mb-8">
        <p className="text-sm text-accent font-medium mb-2">
          Osu, Accra · Freshly prepared daily
        </p>
        <h1 className="text-xl sm:text-3xl font-semibold text-text mb-3">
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
          {settings && (
            <span className="text-sm text-text-muted">
              Delivery fee: {formatMoney(settings.delivery_fee_pesewas)} ·{" "}
              {settings.is_open ? "Open now" : "Currently closed"}
            </span>
          )}
        </div>
      </section>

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
              <div key={n} className="bg-surface border rounded-lg p-4 h-32" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {featured.map((item) => (
              <div
                key={item.id}
                className="bg-surface border rounded-lg p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-medium text-text">{item.name}</h3>
                    <span className="font-semibold text-text whitespace-nowrap">
                      {formatMoney(item.price_pesewas)}
                    </span>
                  </div>
                  {item.description && (
                    <p className="text-sm text-text-muted mt-1 line-clamp-2">
                      {item.description}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => addItem(item)}
                  className="self-start px-4 min-h-[44px] rounded-md border bg-surface text-sm font-medium text-text hover:bg-surface-muted cursor-pointer"
                >
                  Add to cart
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
