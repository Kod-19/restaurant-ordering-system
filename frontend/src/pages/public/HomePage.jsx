import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { Clock3, MapPin, Utensils } from "lucide-react";
import { api } from "../../api/client";
import { formatMoney } from "../../lib/formatMoney";
import { useCart } from "../../context/CartContext";

export function HomePage() {
  const { addItem, showFeedback } = useCart();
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

      <section className="relative overflow-hidden rounded-2xl bg-text p-5 text-white sm:p-8 mb-6">
        {featured[0]?.image_url && (
          <img
            src={featured[0].image_url}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-25"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 to-black/20" />
        <div className="relative">
          <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
            <MapPin className="h-3.5 w-3.5" />
            Osu, Accra
          </p>
          <h1 className="max-w-xl text-3xl font-semibold leading-tight sm:text-4xl">
            Ghanaian favourites, made fresh.
          </h1>
          <p className="mt-3 max-w-lg text-sm text-white/85 sm:text-base">
            Order for delivery or pickup and track your meal from the kitchen.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
          <Link
            to="/menu"
            className="inline-flex items-center justify-center px-5 min-h-[48px] rounded-lg bg-accent text-white font-medium hover:bg-accent-hover"
          >
            Start your order
          </Link>
          </div>
        </div>
      </section>

      {settings && (
        <div className="mb-6 grid grid-cols-2 gap-3">
          <div className="flex min-h-16 items-center gap-3 rounded-xl border bg-surface px-3">
            <Clock3 className="h-5 w-5 shrink-0 text-accent" />
            <div>
              <p className="text-xs text-text-muted">Restaurant</p>
              <p className="text-sm font-semibold">
                {settings.is_open ? "Open now" : "Currently closed"}
              </p>
            </div>
          </div>
          <div className="flex min-h-16 items-center gap-3 rounded-xl border bg-surface px-3">
            <MapPin className="h-5 w-5 shrink-0 text-accent" />
            <div>
              <p className="text-xs text-text-muted">Delivery fee</p>
              <p className="text-sm font-semibold">
                {formatMoney(settings.delivery_fee_pesewas)}
              </p>
            </div>
          </div>
        </div>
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
              <div key={n} className="bg-surface border rounded-lg p-4 h-32" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {featured.map((item) => (
              <div
                key={item.id}
                className="overflow-hidden bg-surface border rounded-xl flex flex-col"
              >
                <div className="h-36 bg-surface-muted flex items-center justify-center overflow-hidden">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Utensils className="h-7 w-7 text-text-muted" />
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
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
                    onClick={() => {
                      addItem(item);
                      showFeedback(`${item.name} added to cart`);
                    }}
                    className="w-full px-4 min-h-[44px] rounded-md bg-accent text-sm font-medium text-white hover:bg-accent-hover cursor-pointer"
                  >
                    Add to cart
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
