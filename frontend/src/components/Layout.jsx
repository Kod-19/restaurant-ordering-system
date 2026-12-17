import { Link, NavLink } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Clock3, MessageCircle, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { api } from "../api/client";
import { useCart } from "../context/CartContext";
import { createWhatsAppLink } from "../lib/whatsapp";

export function Layout({ children }) {
  const { itemCount, feedback } = useCart();
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: api.getSettings,
  });

  const restaurantName = settings?.name || "Mama Esi's Kitchen";
  const whatsappLink = createWhatsAppLink(
    settings?.whatsapp_number,
    `Hello! I'd like to place an order at ${restaurantName}.`
  );

  return (
    <div className="min-h-screen flex flex-col bg-bg text-text">
      {settings && !settings.is_open && (
        <div className="bg-surface-muted border-b px-4 py-2 text-center text-sm text-danger font-medium">
          We are currently closed for online orders. Please check back later.
        </div>
      )}

      <header className="bg-surface border-b sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-3 sm:px-4 py-2 sm:h-16 sm:py-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4">
          <Link
            to="/"
            className="group inline-flex flex-col items-start self-start mb-2 sm:mb-0"
          >
            <span className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-text leading-tight">
              {restaurantName}
            </span>
            <span className="mt-1.5 h-px w-10 bg-accent transition-all duration-200 group-hover:w-14" />
          </Link>

          <nav className="hidden sm:flex sm:items-center sm:gap-3">
            <NavLink
              to="/menu"
              className={({ isActive }) =>
                `inline-flex items-center justify-center px-2 sm:px-3 min-h-[44px] rounded-md text-sm font-medium ${
                  isActive ? "bg-accent-subtle text-accent" : "text-text-muted hover:text-text"
                }`
              }
            >
              Menu
            </NavLink>

            <NavLink
              to="/orders"
              aria-label="My Orders"
              className={({ isActive }) =>
                `inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 min-h-[44px] rounded-md text-sm font-medium ${
                  isActive
                    ? "bg-accent-subtle text-accent"
                    : "text-text-muted hover:text-text"
                }`
              }
            >
              <Clock3 className="w-4 h-4" />
              <span className="sm:hidden">Orders</span>
              <span className="hidden sm:inline">My Orders</span>
            </NavLink>

            <Link
              to="/cart"
              className="inline-flex items-center justify-center gap-2 px-2 sm:px-3 min-h-[44px] rounded-md border bg-surface text-sm font-medium text-text hover:bg-surface-muted"
            >
              <ShoppingBag className="w-4 h-4 text-accent" />
              <span>Cart</span>
              {itemCount > 0 && (
                <span className="px-1.5 py-0.5 text-xs rounded bg-accent text-white">
                  {itemCount}
                </span>
              )}
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-4 pt-5 sm:pt-6 pb-24 sm:pb-28">
        {children}
      </main>

      <footer className="border-t bg-surface mt-12">
        <div className="max-w-4xl mx-auto px-4 py-6 flex flex-col text-center text-sm text-text-muted">
          <p>{restaurantName} · Osu, Accra</p>
          <p>Demo project by KD Studios</p>
        </div>
      </footer>

      {feedback && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-sm rounded-lg bg-text px-4 py-3 text-center text-sm font-medium text-white shadow-xl"
        >
          {feedback}
        </div>
      )}

      <nav className="fixed bottom-0 inset-x-0 z-40 border-t bg-surface/95 backdrop-blur sm:hidden">
        <div className="grid grid-cols-3 max-w-md mx-auto px-2 pb-[env(safe-area-inset-bottom)]">
          <NavLink
            to="/menu"
            className={({ isActive }) =>
              `flex min-h-[64px] flex-col items-center justify-center gap-1 text-xs font-medium ${
                isActive ? "text-accent" : "text-text-muted"
              }`
            }
          >
            <UtensilsCrossed className="w-5 h-5" />
            Menu
          </NavLink>
          <NavLink
            to="/orders"
            className={({ isActive }) =>
              `flex min-h-[64px] flex-col items-center justify-center gap-1 text-xs font-medium ${
                isActive ? "text-accent" : "text-text-muted"
              }`
            }
          >
            <Clock3 className="w-5 h-5" />
            Orders
          </NavLink>
          <NavLink
            to="/cart"
            className={({ isActive }) =>
              `relative flex min-h-[64px] flex-col items-center justify-center gap-1 text-xs font-medium ${
                isActive ? "text-accent" : "text-text-muted"
              }`
            }
          >
            <ShoppingBag className="w-5 h-5" />
            Cart
            {itemCount > 0 && (
              <span className="absolute right-[22%] top-2 min-w-5 rounded-full bg-accent px-1.5 py-0.5 text-[10px] text-white">
                {itemCount}
              </span>
            )}
          </NavLink>
        </div>
      </nav>
    </div>
  );
}
