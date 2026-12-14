import { Link, NavLink } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Clock3, MessageCircle, ShoppingBag } from "lucide-react";
import { api } from "../api/client";
import { useCart } from "../context/CartContext";
import { createWhatsAppLink } from "../lib/whatsapp";

export function Layout({ children }) {
  const { itemCount } = useCart();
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
            className="font-semibold text-base sm:text-lg tracking-tight text-text"
          >
            {restaurantName}
          </Link>

          <nav className="grid grid-cols-3 gap-1 sm:flex sm:items-center sm:gap-3">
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

      <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-4 py-5 sm:py-6">
        {children}
      </main>

      <footer className="border-t bg-surface mt-12">
        <div className="max-w-4xl mx-auto px-4 py-6 text-sm text-text-muted flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>{restaurantName} · Osu, Accra</span>
          <span>Demo project by KD Studios</span>
        </div>
      </footer>

      {whatsappLink && (
        <a
          href={whatsappLink}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Order or ask for support on WhatsApp"
          className="fixed bottom-4 right-4 z-30 inline-flex items-center gap-2 min-h-[48px] px-4 rounded-full bg-success text-white font-medium shadow-lg hover:opacity-90"
        >
          <MessageCircle className="w-5 h-5" />
          <span>WhatsApp</span>
        </a>
      )}
    </div>
  );
}
