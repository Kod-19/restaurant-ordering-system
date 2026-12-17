import { Link, NavLink } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList, Home, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { api } from "../api/client";
import { useCart } from "../context/CartContext";

const LAST_ORDER_KEY = "mama_esis_last_order_token";

export function getLastOrderToken() {
  try {
    return localStorage.getItem(LAST_ORDER_KEY);
  } catch {
    return null;
  }
}

export function saveLastOrderToken(token) {
  try {
    if (token) {
      localStorage.setItem(LAST_ORDER_KEY, token);
    }
  } catch {
    // Ignore storage errors
  }
}

export function Layout({ children }) {
  const { itemCount } = useCart();
  const lastOrderToken = getLastOrderToken();

  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: api.getSettings,
  });

  const restaurantName = settings?.name || "Mama Esi's Kitchen";

  return (
    <div className="min-h-screen flex flex-col bg-bg text-text pb-16 sm:pb-0">
      {settings && !settings.is_open && (
        <div className="bg-surface-muted border-b px-4 py-2 text-center text-sm text-danger font-medium">
          We are currently closed for online orders. Please check back later.
        </div>
      )}

      <header className="bg-surface border-b sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="font-semibold text-lg tracking-tight text-text">
            {restaurantName}
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `hidden sm:inline-flex px-3 py-2 rounded-md text-sm font-medium ${
                  isActive
                    ? "bg-accent-subtle text-accent"
                    : "text-text-muted hover:text-text"
                }`
              }
            >
              Home
            </NavLink>

            <NavLink
              to="/menu"
              className={({ isActive }) =>
                `hidden sm:inline-flex px-3 py-2 rounded-md text-sm font-medium ${
                  isActive
                    ? "bg-accent-subtle text-accent"
                    : "text-text-muted hover:text-text"
                }`
              }
            >
              Menu
            </NavLink>

            {lastOrderToken && (
              <NavLink
                to={`/order/${lastOrderToken}`}
                className={({ isActive }) =>
                  `hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium ${
                    isActive
                      ? "bg-accent-subtle text-accent"
                      : "text-text-muted hover:text-text"
                  }`
                }
              >
                <ClipboardList className="w-4 h-4" />
                <span>Track Order</span>
              </NavLink>
            )}

            <Link
              to="/cart"
              className="inline-flex items-center gap-2 px-3 min-h-[44px] rounded-md border bg-surface text-sm font-medium text-text hover:bg-surface-muted"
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

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6">
        {children}
      </main>

      <footer className="border-t bg-surface mt-12">
        <div className="max-w-4xl mx-auto px-4 py-6 text-sm text-text-muted flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>{restaurantName} · Osu, Accra</span>
          <span>Demo project by KD Studios</span>
        </div>
      </footer>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Mobile navigation"
        className="sm:hidden fixed bottom-0 left-0 right-0 z-30 bg-surface border-t flex items-center justify-around h-16"
      >
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex flex-col items-center justify-center flex-1 h-full text-xs font-medium gap-1 ${
              isActive ? "text-accent" : "text-text-muted"
            }`
          }
        >
          <Home className="w-5 h-5" />
          <span>Home</span>
        </NavLink>

        <NavLink
          to="/menu"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center flex-1 h-full text-xs font-medium gap-1 ${
              isActive ? "text-accent" : "text-text-muted"
            }`
          }
        >
          <UtensilsCrossed className="w-5 h-5" />
          <span>Menu</span>
        </NavLink>

        <NavLink
          to="/cart"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center flex-1 h-full text-xs font-medium gap-1 ${
              isActive ? "text-accent" : "text-text-muted"
            }`
          }
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5" />
            {itemCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 px-1.5 py-0.2 text-[10px] leading-4 rounded-full bg-accent text-white">
                {itemCount}
              </span>
            )}
          </div>
          <span>Cart</span>
        </NavLink>

        {lastOrderToken && (
          <NavLink
            to={`/order/${lastOrderToken}`}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center flex-1 h-full text-xs font-medium gap-1 ${
                isActive ? "text-accent" : "text-text-muted"
              }`
            }
          >
            <ClipboardList className="w-5 h-5" />
            <span>Order</span>
          </NavLink>
        )}
      </nav>
    </div>
  );
}
